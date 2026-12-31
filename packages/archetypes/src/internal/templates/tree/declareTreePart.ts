import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBranchingPlant } from "../../../templates/mechanisms/AutoMovieArchetypeBranchingPlant";
import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A standing tree composed via BranchingPlant (beam trunk, rosette foliage cluster) and hinged lower branches. */
export function declareTreePart(
  params: AutoMovieArchetypeTree.IPartParams,
  forms: typeof AutoMovieArchetypeTree.FORMS,
  jenkins: typeof AutoMovieArchetypeTree.JENKINS,
  breastHeight: typeof AutoMovieArchetypeTree.BREAST_HEIGHT,
  units: typeof AutoMovieArchetypeTree.UNITS,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeTree.Kind = params.kind ?? "whiteOak";
  const baseForm = forms[kind];
  const form = {
    ...baseForm,
    ...params.form,
    wood: { ...baseForm.wood, ...params.form?.wood },
    leaf: { ...baseForm.leaf, ...params.form?.leaf },
    colors: { ...baseForm.colors, ...params.form?.colors },
  };
  const colors = { ...form.colors, ...params.colors };
  const height: M = params.height ?? 24;
  const dbh: M = params.dbh ?? 0.6;
  const crownBaseShare: M = params.crownBase ?? 0.5;
  const moisture: M = params.moisture ?? 0.6;
  const species = params.species;
  const equation = jenkins[kind];
  const allometricKg: M = AutoMovieArchetypeMeasure.exp(
    AutoMovieArchetypeMeasure.sum([
      equation.b0,
      AutoMovieArchetypeMeasure.product([
        equation.b1,
        AutoMovieArchetypeMeasure.ln(AutoMovieArchetypeMeasure.product([100, dbh])),
      ]),
    ]),
  );
  const speciesKg: M | undefined =
    species === undefined
      ? undefined
      : AutoMovieArchetypeMeasure.product([
          species.dryMass,
          AutoMovieArchetypeMeasure.sum([1, moisture]),
        ]);
  const massKg: M = params.massKg ?? speciesKg ?? allometricKg;
  const material = params.material ?? "wood";
  const rawBranches = params.branches ?? 0;
  // Compiler builds no branch members when branch count violates draw.limits.branches.
  const branches =
    typeof rawBranches === "number" && rawBranches >= 1 && rawBranches <= 32 && rawBranches % 1 === 0
      ? rawBranches
      : 0;
  const branchHeight: M = params.branchHeight ?? 2.2;
  const branchGap: M = params.branchGap ?? 0.6;
  const branchLength: M = params.branchLength ?? 2.4;
  const branchDiameter: M = params.branchDiameter ?? 0.14;
  const divergence = params.divergence ?? 137.5;
  const seatOut: M = params.seatOut ?? 0.5;
  const radius = AutoMovieArchetypeMeasure.product([0.5, dbh]);
  const crownBase = AutoMovieArchetypeMeasure.product([crownBaseShare, height]);
  const crownHeight = AutoMovieArchetypeMeasure.difference(height, crownBase);
  const crownWidth = AutoMovieArchetypeMeasure.product([0.6, height]);
  const crownCenter = AutoMovieArchetypeMeasure.sum([
    crownBase,
    AutoMovieArchetypeMeasure.product([0.5, crownHeight]),
  ]);
  const halfCrown = AutoMovieArchetypeMeasure.product([0.5, crownHeight]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  // Compose wind-loaded tapered trunk and scattered rosette foliage cluster via BranchingPlant.
  const plant = AutoMovieArchetypeBranchingPlant.part({
    base: "trunk",
    trunk: {
      matter: { material, color: colors.bark },
      length: crownBase,
      radius,
      tip: AutoMovieArchetypeMeasure.product([0.75, radius]),
      stiffness: 1e10,
      density: 700,
      leaves: form.leaf.count,
      drag: 1.1,
      damping: 0.12,
      ...(params.drawing === undefined ? {} : { drawing: params.drawing }),
    },
    crown: {
      element: {
        type: "box",
        width: form.leaf.width,
        height: 0.005,
        depth: form.leaf.length,
      },
      matter: {
        material,
        color: colors.leaf,
        weight: { type: "drawing" },
      },
      rule: {
        seed: form.leaf.seed,
        place: {
          type: "rosette",
          at: { part: null },
          count: form.leaf.count,
          divergence: 137.5,
          radius: {
            inner: AutoMovieArchetypeMeasure.product([0.1, crownWidth]),
            outer: AutoMovieArchetypeMeasure.product([0.5, crownWidth]),
          },
          pitch: {
            inner: 15,
            outer: form.leaf.pitch,
          },
        },
      },
    },
    publish: {
      ports: {
        base: AutoMovieArchetypePart.ref("trunk", "base"),
      },
    },
  });

  // Ellipsoidal crown volume preserves exact tree height and solid canopy bounds.
  const crownVolumeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material,
      color: colors.leaf,
      weight: { type: "allocated" },
      shape: {
        type: "ellipsoid",
        radii: {
          x: AutoMovieArchetypeMeasure.product([0.5, crownWidth]),
          y: halfCrown,
          z: AutoMovieArchetypeMeasure.product([0.5, crownWidth]),
        },
      },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });

  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    trunk: { frame: AutoMovieArchetypeLocalFrame.turns([0, breastHeight, radius], []), accepts: "both" },
    crownTop: { frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []), accepts: "both" },
    plantMount: { frame: identity, accepts: "base" },
    crownMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, crownCenter, 0], []), accepts: "base" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    trunk: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, breastHeight, radius], [0, 0, 1], [0, 1, 0]),
      width: dbh,
      depth: dbh,
    }),
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    plant: AutoMovieArchetypePart.use(plant),
    crown: AutoMovieArchetypePart.use(crownVolumeLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    plant: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "plantMount"),
      AutoMovieArchetypePart.ref("plant", "base"),
    ),
    crown: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "crownMount"),
      AutoMovieArchetypePart.ref("crown", "base"),
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  if (branches > 0) {
    ports.bole = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, crownBase]), 0], []),
      accepts: "both",
    };
    const branchLeaf = AutoMovieArchetypeBar.between({
      matter: { material, color: colors.bark, weight: { type: "allocated" } },
      from: [0, 0, 0],
      to: [branchLength, 0, 0],
      radius: AutoMovieArchetypeMeasure.product([0.5, branchDiameter]),
    });
    for (let i = 0; i < branches; ++i) {
      const angle = divergence * i;
      const x0 = AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.cos(angle)]);
      const z0 = AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.sin(angle)]);
      const y = AutoMovieArchetypeMeasure.sum([branchHeight, AutoMovieArchetypeMeasure.product([i, branchGap])]);
      const seatR = AutoMovieArchetypeMeasure.sum([radius, seatOut]);
      const sx = AutoMovieArchetypeMeasure.product([seatR, AutoMovieArchetypeMeasure.cos(angle)]);
      const sz = AutoMovieArchetypeMeasure.product([seatR, AutoMovieArchetypeMeasure.sin(angle)]);
      const tipX = AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.sum([radius, branchLength]),
        AutoMovieArchetypeMeasure.cos(angle),
      ]);
      const tipZ = AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.sum([radius, branchLength]),
        AutoMovieArchetypeMeasure.sin(angle),
      ]);
      const jointId = `branch${i}Bend`;
      ports[`branch${i}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([x0, y, z0], [{ axis: "y", degrees: angle }]),
        accepts: "base",
      };
      ports[`branch${i}`] = { frame: AutoMovieArchetypeLocalFrame.turns([x0, y, z0], []), accepts: "both" };
      ports[`branch${i}Tip`] = { frame: AutoMovieArchetypeLocalFrame.turns([tipX, y, tipZ], []), accepts: "both" };
      ports[`seat${i}`] = {
        frame: AutoMovieArchetypeLocalFrame.turns(
          [sx, AutoMovieArchetypeMeasure.sum([y, AutoMovieArchetypeMeasure.product([0.5, branchDiameter])]), sz],
          [],
        ),
        accepts: "both",
      };
      uses[`branch${i}`] = AutoMovieArchetypePart.use(branchLeaf);
      joins[jointId] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", `branch${i}Mount`),
        AutoMovieArchetypePart.ref(`branch${i}`, "base"),
        [-90, 90],
      );
      controls[jointId] = { joint: jointId };
      sites[`branch${i}`] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([x0, y, z0], []),
        ...(params.rupture === undefined
          ? {}
          : {
              bears: AutoMovieArchetypeContact.bears({
                rupture: params.rupture,
                root: [0, y, 0],
              }),
            }),
      });
      sites[`seat${i}`] = AutoMovieArchetypeContact.seat({
        frame: AutoMovieArchetypeLocalFrame.turns(
          [sx, AutoMovieArchetypeMeasure.sum([y, AutoMovieArchetypeMeasure.product([0.5, branchDiameter])]), sz],
          [],
        ),
        width: 0.4,
        depth: 0.4,
      });
    }
  }
  const root = AutoMovieArchetypePart.frame(ports, sites);
  const siteRefs: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    trunk: AutoMovieArchetypePart.ref("root", "trunk"),
  };
  for (let i = 0; i < branches; ++i) {
    siteRefs[`branch${i}`] = AutoMovieArchetypePart.ref("root", `branch${i}`);
    siteRefs[`seat${i}`] = AutoMovieArchetypePart.ref("root", `seat${i}`);
  }
  const fixed: Partial<Record<
    "height" | "dbh" | "crownBase" | "branches" | "branchHeight" | "branchGap" | "branchLength" | "branchDiameter" | "seatOut" | "dryMass" | "dryStem",
    number
  >> = {};
  if (typeof height === "number") fixed.height = height;
  if (typeof dbh === "number") fixed.dbh = dbh;
  if (typeof crownBaseShare === "number") fixed.crownBase = crownBaseShare;
  if (params.branches !== undefined) fixed.branches = params.branches;
  if (typeof branchHeight === "number") fixed.branchHeight = branchHeight;
  if (typeof branchGap === "number") fixed.branchGap = branchGap;
  if (typeof branchLength === "number") fixed.branchLength = branchLength;
  if (typeof branchDiameter === "number") fixed.branchDiameter = branchDiameter;
  if (typeof seatOut === "number") fixed.seatOut = seatOut;
  if (species !== undefined) {
    fixed.dryMass = species.dryMass;
    fixed.dryStem = species.dryStem;
  }

  const constraints = [
    AutoMovieArchetypeDraw.constraint<
      "height" | "dbh" | "crownBase" | "branches" | "branchHeight" | "branchGap" | "branchLength" | "branchDiameter" | "seatOut" | "dryMass" | "dryStem"
    >({
      terms: { crownBase: 1 },
      minimum: 0,
      maximum: 1,
      reason: "The crown begins between the ground and the tree's top.",
    }),
    ...(species !== undefined
      ? [
          ...(params.source === "published"
            ? [
                AutoMovieArchetypeDraw.constraint<"dryMass">({
                  terms: { dryMass: 1 },
                  maximum: -1,
                  reason: "A published tree cannot use a custom species.",
                }),
              ]
            : []),
          AutoMovieArchetypeDraw.constraint<"dryMass" | "dryStem">({
            terms: { dryMass: 1, dryStem: -1 },
            minimum: 0,
            reason: "The trunk is part of the tree's mass.",
          }),
        ]
      : []),
    ...(branches > 0
      ? [
          AutoMovieArchetypeDraw.constraint<"branchLength" | "seatOut">({
            terms: { branchLength: 1, seatOut: -1 },
            minimum: 0,
            reason: "A person sits on the branch, not beyond its end.",
          }),
          AutoMovieArchetypeDraw.constraint<"branchHeight" | "branchDiameter">({
            terms: { branchHeight: 1, branchDiameter: -0.5 },
            minimum: 0,
            reason: "The lowest branch clears the ground.",
          }),
        ]
      : []),
  ];

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      trunk: AutoMovieArchetypePart.ref("root", "trunk"),
      crownTop: AutoMovieArchetypePart.ref("root", "crownTop"),
      ...(branches > 0 ? { bole: AutoMovieArchetypePart.ref("root", "bole") } : {}),
      ...Object.fromEntries(
        Array.from({ length: branches }, (_, i) => [
          [`branch${i}`, AutoMovieArchetypePart.ref("root", `branch${i}`)],
          [`branch${i}Tip`, AutoMovieArchetypePart.ref("root", `branch${i}Tip`)],
          [`seat${i}`, AutoMovieArchetypePart.ref("root", `seat${i}`)],
        ]).flat(),
      ),
    },
    sites: siteRefs,
    totalKg: massKg,
    draw: AutoMovieArchetypeDraw.draw<keyof typeof units | "seatOut">({
      family: "tree",
      units: { ...units, seatOut: "m" },
      fixed,
      choices: {
        kind: { value: kind, options: { whiteOak: {}, douglasFir: {} } },
      },
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive<"height">("m", "Tree height must be positive."),
        dbh: AutoMovieArchetypeDraw.limitPositive<"dbh">("m", "Diameter at breast height must be positive."),
        crownBase: AutoMovieArchetypeDraw.limitRange<"crownBase">("", 0, 1, "The crown begins between the ground and the tree's top."),
        branches: AutoMovieArchetypeDraw.limitCount<"branches">(0, "Lower branches are counted.", 32),
        branchHeight: AutoMovieArchetypeDraw.limitPositive<"branchHeight">("m", "Branch height must be positive."),
        branchGap: AutoMovieArchetypeDraw.limitPositive<"branchGap">("m", "Branch gap must be positive."),
        branchLength: AutoMovieArchetypeDraw.limitPositive<"branchLength">("m", "Branch length must be positive."),
        branchDiameter: AutoMovieArchetypeDraw.limitPositive<"branchDiameter">("m", "Branch diameter must be positive."),
      },
      constraints,
    }),
  });
}
