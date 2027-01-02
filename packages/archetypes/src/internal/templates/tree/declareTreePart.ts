import { TREE_FORMS } from "./TREE_FORMS";
import { TREE_JENKINS } from "./TREE_JENKINS";
import { TREE_BREAST_HEIGHT } from "./TREE_BREAST_HEIGHT";
import { TREE_UNITS } from "./TREE_UNITS";
import { TREE_BANDS } from "./TREE_BANDS";
import type {
  IAutoMovieModelBand,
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
  params: AutoMovieArchetypeTree.IPartParams = {},
): IAutoMoviePartAssembly {
  const forms: typeof AutoMovieArchetypeTree.FORMS = TREE_FORMS;
  const jenkins: typeof AutoMovieArchetypeTree.JENKINS = TREE_JENKINS;
  const breastHeight: typeof AutoMovieArchetypeTree.BREAST_HEIGHT = TREE_BREAST_HEIGHT;
  const units: typeof AutoMovieArchetypeTree.UNITS = TREE_UNITS;
  const published: typeof AutoMovieArchetypeTree.BANDS = TREE_BANDS;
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
  type Dimension = keyof typeof units | "seatOut" | "metre" | "kilogram" | "massKg";
  const fixed: Partial<Record<Dimension, number>> = {};
  const bindings: Partial<Record<Dimension, M>> = {};
  function input(name: Dimension, value: M): M {
    if (typeof value === "number") {
      fixed[name] = value;
      return value;
    }
    bindings[name] = value;
    return { dimension: name };
  }
  const species = params.species;
  const bands: Partial<Record<AutoMovieArchetypeTree.TreeDimension, IAutoMovieModelBand>> = {};
  function treeSize(name: AutoMovieArchetypeTree.TreeDimension, specimen: number): M {
    const value = params[name];
    if (value !== undefined) return input(name, value);
    if (params.source === "specimen" || species !== undefined) return input(name, specimen);
    bands[name] = published[kind][name];
    return { dimension: name };
  }
  const height = treeSize("height", 24);
  const dbh = treeSize("dbh", 0.6);
  const crownBaseShare = treeSize("crownBase", 0.5);
  const equation = jenkins[kind];
  // Jenkins takes the numerical diameter in centimetres and returns kilograms.
  const metres = AutoMovieArchetypeMeasure.ratio({ dimension: "dbh" }, { dimension: "metre" });
  const allometricKg: M = AutoMovieArchetypeMeasure.product([
    { dimension: "kilogram" },
    AutoMovieArchetypeMeasure.exp(
      AutoMovieArchetypeMeasure.sum([
        equation.b0,
        AutoMovieArchetypeMeasure.product([
          equation.b1,
          AutoMovieArchetypeMeasure.ln(AutoMovieArchetypeMeasure.product([100, metres])),
        ]),
      ]),
    ),
  ]);
  // Jenkins et al. (2003), Table 6. Wood and bark share the same moisture fraction.
  function stemFraction([intercept, slope]: readonly [number, number]): M {
    return AutoMovieArchetypeMeasure.exp(AutoMovieArchetypeMeasure.sum([
      intercept,
      AutoMovieArchetypeMeasure.ratio(slope, AutoMovieArchetypeMeasure.product([100, metres])),
    ]));
  }
  const wet: M = AutoMovieArchetypeMeasure.sum([
    1, treeSize("moisture", species === undefined ? 0 : 0.6),
  ]);
  const massKg: M = params.massKg === undefined
    ? AutoMovieArchetypeMeasure.product([species === undefined ? allometricKg : { dimension: "dryMass" }, wet])
    : input("massKg", params.massKg);
  const trunkKg: M = species === undefined
    ? AutoMovieArchetypeMeasure.product([massKg, AutoMovieArchetypeMeasure.sum([
        stemFraction(equation.stemWood), stemFraction(equation.stemBark),
      ])])
    : AutoMovieArchetypeMeasure.product([{ dimension: "dryStem" }, wet]);
  const material = params.material ?? "wood";
  const rawBranches = params.branches === undefined ? 0 : params.branches;
  // Compiler builds no branch members when branch count violates draw.limits.branches.
  const branches =
    typeof rawBranches === "number" && rawBranches >= 1 && rawBranches <= 32 && rawBranches % 1 === 0
      ? rawBranches
      : 0;
  const branchHeight = input("branchHeight", params.branchHeight ?? 2.2);
  const branchGap = input("branchGap", params.branchGap ?? 0.6);
  const branchLength = input("branchLength", params.branchLength ?? 2.4);
  const branchDiameter = input("branchDiameter", params.branchDiameter ?? 0.14);
  const divergence = params.divergence ?? 137.5;
  const seatOut = input("seatOut", params.seatOut ?? 0.5);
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

  // The measured stem is cylindrical from the soil to the crown base.
  const plant = AutoMovieArchetypeBranchingPlant.part({
    base: "trunk",
    trunk: {
      matter: { material, color: colors.bark },
      length: crownBase,
      radius,
      stiffness: 1e10,
      density: 700,
      massKg: trunkKg,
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

  // The drawn leaves accompany a transparent collider carrying the remaining mass.
  const crownVolumeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material,
      color: colors.leaf,
      opacity: 0,
      weight: { type: "allocated" },
      shape: { type: "sphere", radius: halfCrown },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });

  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    trunk: { frame: AutoMovieArchetypeLocalFrame.turns([0, breastHeight, radius], []), accepts: "both" },
    crownTop: { frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []), accepts: "both" },
    plantMount: { frame: identity, accepts: "support" },
    crownMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, crownCenter, 0], []), accepts: "support" },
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
    const bole = AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.product([0.5, crownBase]), 0], [0, 0, 1], [0, 1, 0],
    );
    ports.bole = { frame: bole, accepts: "both" };
    sites.bole = AutoMovieArchetypeContact.grip({ frame: bole, length: crownBase, radius });

    const branchRadius = AutoMovieArchetypeMeasure.product([0.5, branchDiameter]);
    const reach = AutoMovieArchetypeMeasure.sum([radius, branchLength]);
    const middle = AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([0.5, branchLength])]);
    const grip = AutoMovieArchetypeLocalFrame.turns([0, 0, middle], [{ axis: "y", degrees: -90 }]);
    const seat = AutoMovieArchetypeLocalFrame.turns([0, branchRadius, AutoMovieArchetypeMeasure.sum([radius, seatOut])], []);
    const strength = params.rupture === undefined ? {} : {
      bears: AutoMovieArchetypeContact.bears({ rupture: params.rupture, root: [0, 0, radius] }),
    };
    const bar = AutoMovieArchetypeBar.between({
      matter: { material, color: colors.bark, weight: { type: "allocated" } },
      from: [0, 0, 0],
      to: [0, 0, reach],
      radius: branchRadius,
    });
    const branchLeaf = AutoMovieArchetypePart.leaf({
      element: bar.element,
      ports: {
        ...bar.ports,
        grip: { frame: grip, accepts: "both" },
        seat: { frame: seat, accepts: "both" },
        tip: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, reach], []), accepts: "both" },
      },
      sites: {
        grip: AutoMovieArchetypeContact.grip({ frame: grip, length: branchLength, radius: branchRadius, ...strength }),
        seat: AutoMovieArchetypeContact.seat({ frame: seat, width: branchDiameter, depth: seatOut, ...strength }),
      },
    });
    for (let i = 0; i < branches; ++i) {
      const angle = AutoMovieArchetypeMeasure.product([divergence, i]);
      const y = AutoMovieArchetypeMeasure.sum([branchHeight, AutoMovieArchetypeMeasure.product([i, branchGap])]);
      const jointId = `branch${i}Bend`;
      ports[`branch${i}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([0, y, 0], [{ axis: "y", degrees: angle }]),
        accepts: "support",
      };
      uses[`branch${i}`] = AutoMovieArchetypePart.use(branchLeaf, { densityFrom: ["plant", "trunk"] });
      joins[jointId] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", `branch${i}Mount`),
        AutoMovieArchetypePart.ref(`branch${i}`, "base"),
        [-90, 90],
      );
      controls[jointId] = { joint: jointId };
      // Keep the stationary junction on the bark. The public grip and seat move with the arm.
      sites[`branch${i}`] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([
          AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.sin(angle)]),
          y,
          AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.cos(angle)]),
        ], []),
        ...(params.rupture === undefined ? {} : {
          bears: AutoMovieArchetypeContact.bears({ rupture: params.rupture, root: [0, y, 0] }),
        }),
      });
    }
  }
  const root = AutoMovieArchetypePart.frame(ports, sites);
  const siteRefs: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    trunk: AutoMovieArchetypePart.ref("root", "trunk"),
  };
  if (branches > 0) siteRefs.bole = AutoMovieArchetypePart.ref("root", "bole");
  for (let i = 0; i < branches; ++i) {
    siteRefs[`branch${i}`] = AutoMovieArchetypePart.ref(`branch${i}`, "grip");
    siteRefs[`seat${i}`] = AutoMovieArchetypePart.ref(`branch${i}`, "seat");
  }
  fixed.branches = rawBranches;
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
          [`branch${i}`, AutoMovieArchetypePart.ref(`branch${i}`, "grip")],
          [`branch${i}Tip`, AutoMovieArchetypePart.ref(`branch${i}`, "tip")],
          [`seat${i}`, AutoMovieArchetypePart.ref(`branch${i}`, "seat")],
        ]).flat(),
      ),
    },
    sites: siteRefs,
    totalKg: massKg,
    ...(Object.keys(bindings).length === 0 ? {} : { bindings }),
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "tree",
      bands,
      unseeded: "midpoint",
      units: { ...units, seatOut: "m", metre: "m", kilogram: "kg", massKg: "kg" },
      fixed: { ...fixed, metre: 1, kilogram: 1 },
      choices: {
        kind: { value: kind, options: { whiteOak: {}, douglasFir: {} } },
      },
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive<"height">("m", "Tree height must be positive."),
        dbh: AutoMovieArchetypeDraw.limitPositive<"dbh">("m", "Diameter at breast height must be positive."),
        crownBase: AutoMovieArchetypeDraw.limitRange<"crownBase">("", 0, 1, "The crown begins between the ground and the tree's top."),
        moisture: AutoMovieArchetypeDraw.limitRange<"moisture">("", 0, null, "Green wood holds its dry mass and its water."),
        ...(species === undefined ? {} : {
          dryMass: AutoMovieArchetypeDraw.limitPositive<"dryMass">("kg", "The above-ground dry mass must be positive."),
          dryStem: AutoMovieArchetypeDraw.limitPositive<"dryStem">("kg", "The trunk dry mass must be positive."),
        }),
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
