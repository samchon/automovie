import { FLOWER_REFERENCE } from "./FLOWER_REFERENCE";
import { FLOWER_FORM } from "./FLOWER_FORM";
import { FLOWER_COLORS } from "./FLOWER_COLORS";
import { FLOWER_UNITS } from "./FLOWER_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFlower } from "../../../templates/nature/AutoMovieArchetypeFlower";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** An oxeye daisy whose segmented stem bends through coupled hinges, with stem leaves and raised disc. */
export function declareFlowerPart(
  params: AutoMovieArchetypeFlower.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFlower.REFERENCE = FLOWER_REFERENCE;
  const defaultForm: typeof AutoMovieArchetypeFlower.FORM = FLOWER_FORM;
  const defaultColors: typeof AutoMovieArchetypeFlower.COLORS = FLOWER_COLORS;
  const units: typeof AutoMovieArchetypeFlower.UNITS = FLOWER_UNITS;
  const form = { ...defaultForm, ...params.form };
  const colors = { ...defaultColors, ...params.colors };
  const height: M = params.height ?? 0.6096;
  const bloom: M = params.bloom ?? 0.0381;
  const leafLength: M = params.leaf ?? 0.1;
  const massKg: M = params.massKg ?? reference.mass;
  const material = params.material ?? "wood";
  const stemRadius: M = form.stemRadius;
  const stemTop: M = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.difference(height, form.rayThickness),
    form.discThickness,
  );
  const segLen: M = AutoMovieArchetypeMeasure.product([0.25, stemTop]);

  const stemSeg = (includeDrawing: boolean) =>
    AutoMovieArchetypeTurned.solid({
      matter: { material, color: colors.stem, weight: { type: "allocated" } },
      stations: [
        { y: 0, radius: stemRadius },
        { y: segLen, radius: stemRadius },
      ],
      ...(includeDrawing && params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });

  const bloomRadius: M = AutoMovieArchetypeMeasure.product([0.5, bloom]);
  const raysLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material: "fabric", color: colors.rays, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: bloomRadius },
      { y: form.rayThickness, radius: bloomRadius },
    ],
  });
  const discRadius: M = AutoMovieArchetypeMeasure.product([form.disc, bloomRadius]);
  const discLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material: "fabric", color: colors.disc, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: discRadius },
      { y: form.discThickness, radius: discRadius },
    ],
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const bloomSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([0, form.rayThickness, 0], [0, 1, 0], [0, 0, 1]),
    width: bloom,
    depth: bloom,
  });

  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    stemMount: { frame: identity, accepts: "support" },
  };
  const root = AutoMovieArchetypePart.frame(rootPorts);

  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    root: AutoMovieArchetypePart.use(root),
    stem0: AutoMovieArchetypePart.use(stemSeg(true)),
    stem1: AutoMovieArchetypePart.use(stemSeg(false)),
    stem2: AutoMovieArchetypePart.use(stemSeg(false)),
    stem3: AutoMovieArchetypePart.use(stemSeg(false)),
    rays: AutoMovieArchetypePart.use(raysLeaf),
    disc: AutoMovieArchetypePart.use(discLeaf),
  };

  // Wire all four stem controls directly to real hinge joints along the stem chain.
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    stem: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "stemMount"),
      AutoMovieArchetypePart.ref("stem0", "base"),
      [-90, 90],
    ),
    stemBend: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("stem0", "top"),
      AutoMovieArchetypePart.ref("stem1", "base"),
      [-90, 90],
    ),
    stemBend2: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("stem1", "top"),
      AutoMovieArchetypePart.ref("stem2", "base"),
      [-90, 90],
      { drive: "follower" },
    ),
    stemBend3: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("stem2", "top"),
      AutoMovieArchetypePart.ref("stem3", "base"),
      [-90, 90],
      { drive: "follower" },
    ),
    rays: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("stem3", "top"),
      AutoMovieArchetypePart.ref("rays", "base"),
    ),
    // Disc rests on top of rays rather than sharing its origin.
    disc: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rays", "top"),
      AutoMovieArchetypePart.ref("disc", "base"),
    ),
  };

  // Declare stem leaves when valid leaf count is stated.
  const leafCount = typeof form.leaves === "number" && form.leaves >= 0 && form.leaves % 1 === 0 ? form.leaves : 0;
  if (leafCount > 0) {
    const bladeLeaf = AutoMovieArchetypeBlock.part({
      width: AutoMovieArchetypeMeasure.product([form.leafWidth, leafLength]),
      height: form.leafThickness,
      depth: leafLength,
      by: "back",
      matter: { material: "fabric", color: colors.leaf, weight: { type: "allocated" } },
    });
    const hostPorts: Record<string, IAutoMoviePartPort> = {
      base: { frame: identity, accepts: "both" },
    };
    for (let i = 0; i < leafCount; ++i) {
      const bearing = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(360, leafCount), i]);
      const y = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(i + 1, leafCount + 1), segLen]);
      hostPorts[`leafMount${i}`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([0, y, 0], [
          { axis: "y", degrees: bearing },
          { axis: "x", degrees: -form.leafRise },
        ]),
        accepts: "support",
      };
      uses[`leaf${i}`] = AutoMovieArchetypePart.use(bladeLeaf);
      joins[`leaf${i}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("leafHost", `leafMount${i}`),
        AutoMovieArchetypePart.ref(`leaf${i}`, "base"),
      );
    }
    uses.leafHost = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(hostPorts));
    joins.leafHost = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("stem0", "base"),
      AutoMovieArchetypePart.ref("leafHost", "base"),
    );
  }

  // Bloom frame attaches at the top of stem3 with independent tilt and carries the bloom site.
  const bloomFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      bloom: { frame: AutoMovieArchetypeLocalFrame.turns([0, form.rayThickness, 0], []), accepts: "both" },
    },
    { bloom: bloomSite },
  );
  uses.bloomHead = AutoMovieArchetypePart.use(bloomFrame);
  joins.bloomHead = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("stem3", "top"),
    AutoMovieArchetypePart.ref("bloomHead", "base"),
  );

  const couplings = [
    AutoMovieArchetypeCoupling.follow({ id: "stemBend2Follows", leader: "stemBend", follower: "stemBend2" }),
    AutoMovieArchetypeCoupling.follow({ id: "stemBend3Follows", leader: "stemBend", follower: "stemBend3" }),
  ];
  const fixed: Partial<Record<"height" | "bloom" | "leaf" | "mass" | "leaves", number>> = {
    leaves: form.leaves,
  };
  if (typeof height === "number") fixed.height = height;
  if (typeof bloom === "number") fixed.bloom = bloom;
  if (typeof leafLength === "number") fixed.leaf = leafLength;
  if (typeof massKg === "number") fixed.mass = massKg;

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    controls: {
      stem: { joint: "stem" },
      stemBend: { joint: "stemBend" },
      stemBend2: { joint: "stemBend2" },
      stemBend3: { joint: "stemBend3" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      bloom: AutoMovieArchetypePart.ref("bloomHead", "bloom"),
    },
    sites: { bloom: AutoMovieArchetypePart.ref("bloomHead", "bloom") },
    rig: { couplings },
    totalKg: massKg,
    draw: AutoMovieArchetypeDraw.draw<"height" | "bloom" | "leaf" | "mass" | "leaves">({
      family: "flower",
      units: { ...units, leaves: "" },
      fixed,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive<"height">("m", "Flower height must be positive."),
        bloom: AutoMovieArchetypeDraw.limitPositive<"bloom">("m", "Bloom diameter must be positive."),
        leaf: AutoMovieArchetypeDraw.limitPositive<"leaf">("m", "Leaf length must be positive."),
        mass: AutoMovieArchetypeDraw.limitPositive<"mass">("kg", "Flower mass must be positive."),
        leaves: AutoMovieArchetypeDraw.limitCount<"leaves">(0, "Stem leaf count must be a whole number."),
      },
      constraints: [
        AutoMovieArchetypeDraw.constraint<"height" | "bloom" | "leaf" | "mass" | "leaves">({
          terms: {
            height: 1,
            bloom: AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sin(form.tilt)]),
          },
          minimum: 0,
          open: "minimum",
          reason: "The stem rises from the ground to the bloom.",
        }),
      ],
    }),
  });
}
