import { SPINNING_ROD_REFERENCE } from "./SPINNING_ROD_REFERENCE";
import { SPINNING_ROD_COLORS } from "./SPINNING_ROD_COLORS";
import { SPINNING_ROD_UNITS } from "./SPINNING_ROD_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeHoop } from "../../../primitives/shapes/AutoMovieArchetypeHoop";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeSpinningRod } from "../../../templates/props/tool/AutoMovieArchetypeSpinningRod";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A spinning rod with a hinged reel crank, coupled rotor, line guides and optional bending blank. */
export function declareSpinningRodPart(
  params: AutoMovieArchetypeSpinningRod.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSpinningRod.REFERENCE = SPINNING_ROD_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeSpinningRod.COLORS = SPINNING_ROD_COLORS;
  const units: typeof AutoMovieArchetypeSpinningRod.UNITS = SPINNING_ROD_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = [
    "length",
    "gripDiameter",
    "crank",
    "gripLength",
    "blankDiameter",
    "tipDiameter",
    "reelDrop",
    "spool",
    "spoolLength",
    "handleReach",
    "knobDiameter",
    "knobLength",
    "guide",
    "guideWire",
    "line",
    "reelWidth",
    "reelHeight",
    "reelDepth",
    "reelRise",
    "reelRod",
    "rotorWire",
  ];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.retrieve === undefined &&
    params.bow === undefined &&
    params.guides === undefined &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const lengthInput = params.length ?? reference.length;
  const length: M = typeof lengthInput === "number" ? lengthInput : { dimension: "length" };
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const gripLength: M = params.gripLength ?? 0.18;
  const blankDiameter: M = params.blankDiameter ?? 0.012;
  const tipDiameter: M = params.tipDiameter ?? 0.003;
  const reelDrop: M = params.reelDrop ?? 0.06;
  const reelWidth: M = params.reelWidth ?? 0.05;
  const reelHeight: M = params.reelHeight ?? 0.055;
  const reelDepth: M = params.reelDepth ?? 0.04;
  const crank: M = params.crank ?? reference.crank;
  const knobLength = params.knobLength ?? 0.025;
  const knobRadius = AutoMovieArchetypeMeasure.product([0.5, params.knobDiameter ?? 0.016]);
  const armX = AutoMovieArchetypeMeasure.difference(knobLength, params.handleReach ?? 0.055);
  const halfCrank = AutoMovieArchetypeMeasure.product([0.5, crank]);
  const guideRadius: M = params.guide ?? 0.008;
  const guideWire: M = params.guideWire ?? 0.001;
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const suppliedHandle = params.handle !== undefined;

  const blankLength = AutoMovieArchetypeMeasure.difference(length, gripLength);
  const blankRaw = AutoMovieArchetypeTurned.solid({
    matter: matter("composite", colors.blank, 1500),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, blankDiameter]) },
      { y: blankLength, radius: AutoMovieArchetypeMeasure.product([0.5, tipDiameter]) },
    ],
  });
  const rodLeaf = AutoMovieArchetypePart.leaf({
    ...blankRaw,
    sites: {
      ...blankRaw.sites,
      tip: AutoMovieArchetypeContact.tip({ frame: AutoMovieArchetypeLocalFrame.turns([0, blankLength, 0], []) }),
    },
    ports: {
      ...blankRaw.ports,
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: -90 }]),
        "both",
      ),
    },
  });
  const gripLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("cork", colors.grip, 240),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]) },
      { y: gripLength, radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]) },
    ],
  });
  const reelLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("aluminium", colors.reel, 2700),
      shape: { type: "box", width: reelWidth, height: reelHeight, depth: reelDepth },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const crankArmLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("aluminium", colors.reel, 2700),
      shape: { type: "box", width: 0.008, height: crank, depth: 0.012 },
    },
    ports: {
      base: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, halfCrank, 0], [{ axis: "z", degrees: 90 }]),
        accepts: "both",
      },
      knob: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, halfCrank]), 0], [{ axis: "z", degrees: 90 }]),
        accepts: "support",
      },
    },
  });
  const knob = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("rubber", colors.knob, 1100),
      shape: { type: "cylinder", radius: knobRadius, height: knobLength },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, knobLength]), 0], []),
        "base",
      ),
    },
    sites: {
      crankGrip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [0, 1, 0]),
        length: knobLength,
        radius: knobRadius,
      }),
    },
  });
  const rotorLeaf = AutoMovieArchetypeHoop.whole({
    matter: matter("aluminium", colors.reel, 2700),
    radius: AutoMovieArchetypeMeasure.product([0.5, reelDepth]),
    tube: 0.003,
  });

  const reelY = AutoMovieArchetypeMeasure.sum([gripLength, params.reelRise ?? 0.05]);
  const reelZ = AutoMovieArchetypeMeasure.product([-1, reelDrop]);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    rodMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, gripLength, 0], [{ axis: "z", degrees: -90 }]), accepts: "support" },
    gripMount: { frame: identity, accepts: "support" },
    reelMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, reelY, reelZ], []), accepts: "support" },
    crankMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([armX, reelY, reelZ], [{ axis: "z", degrees: 90 }]),
      accepts: "support",
    },
    rotorMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([reelY, AutoMovieArchetypeMeasure.product([0.5, reelHeight])]), reelZ], []),
      accepts: "support",
    },
  };

  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    rod: AutoMovieArchetypePart.use(rodLeaf),
    grip: params.handle === undefined
      ? AutoMovieArchetypePart.use(gripLeaf)
      : ("part" in params.handle
          ? AutoMovieArchetypePart.use(params.handle.part, {
              ...params.handle,
              slot: AutoMovieArchetypePart.slot(params.handle.slot, { mount: "base", sites: { grip: { surface: "point" } } }),
            })
          : AutoMovieArchetypePart.use(params.handle, {
              slot: { demand: { mount: "base", sites: { grip: { surface: "point" } } } },
            })),
    reel: AutoMovieArchetypePart.use(reelLeaf),
    crankArm: AutoMovieArchetypePart.use(crankArmLeaf),
    knob: AutoMovieArchetypePart.use(knob),
    rotor: AutoMovieArchetypePart.use(rotorLeaf),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    grip: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "gripMount"),
      AutoMovieArchetypePart.ref("grip", "base"),
    ),
    reel: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "reelMount"),
      AutoMovieArchetypePart.ref("reel", "base"),
    ),
    crank: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "crankMount"),
      AutoMovieArchetypePart.ref("crankArm", "base"),
      "endless",
    ),
    knob: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("crankArm", "knob"),
      AutoMovieArchetypePart.ref("knob", "base"),
    ),
    rotor: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "rotorMount"),
      AutoMovieArchetypePart.ref("rotor", "base"),
      "endless",
      { drive: "follower" },
    ),
    rod: params.bow === undefined
      ? AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("root", "rodMount"),
          AutoMovieArchetypePart.ref("rod", "base"),
        )
      : AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref("root", "rodMount"),
          AutoMovieArchetypePart.ref("rod", "base"),
          [AutoMovieArchetypeMeasure.product([-1, params.bow]), params.bow],
        ),
  };

  // Emit line guides along the blank when guides is a valid whole count.
  const guideCount = typeof params.guides === "number" ? params.guides : 5;
  const validGuides = typeof guideCount === "number" && guideCount >= 0 && guideCount <= 16 && guideCount % 1 === 0 ? guideCount : 0;
  if (validGuides > 0) {
    const guideLeaf = AutoMovieArchetypeHoop.whole({
      matter: matter("steel", colors.reel, 7850),
      radius: guideRadius,
      tube: guideWire,
    });
    for (let i = 0; i < validGuides; ++i) {
      const share = (i + 1) / (validGuides + 1);
      const gy = AutoMovieArchetypeMeasure.sum([gripLength, AutoMovieArchetypeMeasure.product([share, blankLength])]);
      ports[`guide${i}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([0, gy, AutoMovieArchetypeMeasure.product([-1, guideRadius])], []),
        accepts: "support",
      };
      uses[`guide${i}`] = AutoMovieArchetypePart.use(guideLeaf);
      joins[`guide${i}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", `guide${i}Mount`),
        AutoMovieArchetypePart.ref(`guide${i}`, "base"),
      );
    }
  }

  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0],
              [0, 0, -1],
              [0, 1, 0],
            ),
            length: gripLength,
            radius: AutoMovieArchetypeMeasure.product([0.5, gripDiameter]),
          }),
        }),
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  uses.root = AutoMovieArchetypePart.use(root);
  const couplings = [
    AutoMovieArchetypeCoupling.follow(
      { id: "rotorFollows", leader: "crank", follower: "rotor" },
      AutoMovieArchetypeMeasure.ratio(
        params.retrieve ?? reference.retrieve,
        AutoMovieArchetypeMeasure.product([2 * Math.PI, params.spool ?? 0.04]),
      ),
    ),
  ];
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    controls: {
      crank: { joint: "crank" },
      rotor: { joint: "rotor" },
      ...(params.bow === undefined ? {} : { bow: { joint: "rod" } }),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("grip", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      tip: AutoMovieArchetypePart.ref("rod", "tip"),
      crankGrip: AutoMovieArchetypePart.ref("knob", "crankGrip"),
    },
    rig: { couplings },
    ...(kg === undefined ? {} : { totalKg: kg }),
    ...(typeof lengthInput === "number" ? {} : { bindings: { length: lengthInput } }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "spinningRod",
      units: { ...units, guides: "" },
      fixed: { guides: guideCount, ...(typeof lengthInput === "number" ? { length: lengthInput } : {}) },
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive("m", "Rod length must be positive."),
        guides: AutoMovieArchetypeDraw.limitCount(0, "Guide count must be between 0 and 16.", 16),
      },
    }),
  });
}
