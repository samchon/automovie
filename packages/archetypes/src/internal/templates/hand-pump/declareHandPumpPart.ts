import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeHandPump } from "../../../templates/props/AutoMovieArchetypeHandPump";
import { HAND_PUMP_CONSTANTS } from "./HAND_PUMP_CONSTANTS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Dimension = Exclude<AutoMovieArchetypeHandPump.Dimension, "mass">;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
): AutoMovieArchetypeMatter.ManyMatter {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/**
 * Declare a manual hand water pump standing on the origin, spout toward `+Z`
 * and articulated lever extending toward `-Z`.
 */
export function declareHandPumpPart(
  params: AutoMovieArchetypeHandPump.IPartParams = {},
): IAutoMoviePartAssembly {
  const ref = HAND_PUMP_CONSTANTS.reference;
  const colors = { ...HAND_PUMP_CONSTANTS.colors, ...params.colors };

  const height: Measure = params.height ?? ref.height;
  const baseDiameter: Measure = params.baseDiameter ?? ref.baseDiameter;
  const baseHeight: Measure = params.baseHeight ?? ref.baseHeight;
  const barrelDiameter: Measure = params.barrelDiameter ?? ref.barrelDiameter;
  const spoutHeight: Measure = params.spoutHeight ?? ref.spoutHeight;
  const spoutReach: Measure = params.spoutReach ?? ref.spoutReach;
  const spoutDrop: Measure = params.spoutDrop ?? ref.spoutDrop;
  const spoutDiameter: Measure = params.spoutDiameter ?? ref.spoutDiameter;
  const pivotHeight: Measure = params.pivotHeight ?? ref.pivotHeight;
  const fulcrumOffset: Measure = params.fulcrumOffset ?? ref.fulcrumOffset;
  const leverLength: Measure = params.leverLength ?? ref.leverLength;
  const leverDiameter: Measure = params.leverDiameter ?? ref.leverDiameter;
  const gripLength: Measure = params.gripLength ?? ref.gripLength;
  const gripDiameter: Measure = params.gripDiameter ?? ref.gripDiameter;
  const leverStroke: Measure = params.leverStroke ?? ref.leverStroke;

  const allocated = params.kg !== undefined;
  const bodyMatter = matterOf("castIron", allocated, colors.body);
  const leverMatter = matterOf("castIron", allocated, colors.lever);
  const gripMatter = matterOf("wood", allocated, colors.grip);

  const baseR: Measure = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const barrelR: Measure = AutoMovieArchetypeMeasure.product([0.5, barrelDiameter]);
  const pedestalR: Measure = AutoMovieArchetypeMeasure.product([0.72, barrelR]);
  const capR: Measure = AutoMovieArchetypeMeasure.product([1.08, barrelR]);
  const barrelHeight: Measure = AutoMovieArchetypeMeasure.difference(height, baseHeight);
  const spoutR: Measure = AutoMovieArchetypeMeasure.product([0.5, spoutDiameter]);
  const spoutTipZ: Measure = AutoMovieArchetypeMeasure.sum([barrelR, spoutReach]);
  const spoutOutletY: Measure = AutoMovieArchetypeMeasure.difference(spoutHeight, spoutDrop);
  const spoutBend: Measure = AutoMovieArchetypeMeasure.least([
    spoutR,
    AutoMovieArchetypeMeasure.product([0.5, spoutDrop]),
  ]);

  const pivotZ: Measure = AutoMovieArchetypeMeasure.product([
    -1,
    AutoMovieArchetypeMeasure.sum([barrelR, fulcrumOffset]),
  ]);
  const leverR: Measure = AutoMovieArchetypeMeasure.product([0.5, leverDiameter]);
  const gripR: Measure = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const gripStart: Measure = AutoMovieArchetypeMeasure.difference(leverLength, gripLength);
  const gripCenter: Measure = AutoMovieArchetypeMeasure.difference(
    leverLength,
    AutoMovieArchetypeMeasure.product([0.5, gripLength]),
  );
  const gripStartZ: Measure = AutoMovieArchetypeMeasure.difference(pivotZ, gripStart);
  const gripEndZ: Measure = AutoMovieArchetypeMeasure.difference(pivotZ, leverLength);
  const gripCenterZ: Measure = AutoMovieArchetypeMeasure.difference(pivotZ, gripCenter);

  const flangeLeaf = AutoMovieArchetypeTurned.solid({
    matter: bodyMatter,
    stations: [
      { y: 0, radius: baseR },
      { y: baseHeight, radius: baseR },
    ],
  });

  const columnLeaf = AutoMovieArchetypeTurned.solid({
    matter: bodyMatter,
    stations: [
      { y: 0, radius: pedestalR },
      { y: AutoMovieArchetypeMeasure.product([0.35, barrelHeight]), radius: pedestalR },
      { y: AutoMovieArchetypeMeasure.product([0.45, barrelHeight]), radius: barrelR },
      { y: AutoMovieArchetypeMeasure.product([0.92, barrelHeight]), radius: barrelR },
      { y: barrelHeight, radius: capR },
    ],
  });

  const spoutLeaf = AutoMovieArchetypeBar.bent({
    matter: bodyMatter,
    points: [
      [0, spoutHeight, 0],
      [0, spoutHeight, spoutTipZ],
      [0, spoutOutletY, spoutTipZ],
    ],
    radius: spoutR,
    bendRadius: spoutBend,
  });

  const fulcrumLeaf = AutoMovieArchetypeBar.between({
    matter: bodyMatter,
    from: [0, pivotHeight, 0],
    to: [0, pivotHeight, pivotZ],
    radius: leverR,
  });

  const leverArmLeaf = AutoMovieArchetypeBar.between({
    matter: leverMatter,
    from: [0, pivotHeight, pivotZ],
    to: [0, pivotHeight, gripStartZ],
    radius: leverR,
  });

  const leverHandleLeaf = AutoMovieArchetypeBar.between({
    matter: gripMatter,
    from: [0, pivotHeight, gripStartZ],
    to: [0, pivotHeight, gripEndZ],
    radius: gripR,
    round: true,
  });

  const baseSite: Site = AutoMovieArchetypeContact.rest({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    radius: baseR,
  });

  const spoutSite: Site = AutoMovieArchetypeContact.mouth({
    frame: AutoMovieArchetypeLocalFrame.facing([0, spoutOutletY, spoutTipZ], [0, -1, 0], [1, 0, 0]),
    radius: spoutR,
  });

  const leverGripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, pivotHeight, gripCenterZ], [0, 1, 0], [0, 0, -1]),
    length: gripLength,
    radius: gripR,
  });

  const hingeFrame = AutoMovieArchetypeLocalFrame.facing([0, pivotHeight, pivotZ], [1, 0, 0], [0, 0, 1]);

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    columnMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, baseHeight, 0], [0, 0, 0, 1]),
      "support",
    ),
    leverMount: AutoMovieArchetypeLocalFrame.port(hingeFrame, "support"),
    spout: AutoMovieArchetypeLocalFrame.port(spoutSite.frame, "support"),
  };

  const leverPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(hingeFrame, "base"),
    origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    leverGrip: AutoMovieArchetypeLocalFrame.port(leverGripSite.frame, "support"),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(bodyPorts, { base: baseSite, spout: spoutSite }),
    ),
    flange: AutoMovieArchetypePart.use(flangeLeaf),
    column: AutoMovieArchetypePart.use(columnLeaf),
    spout: AutoMovieArchetypePart.use(spoutLeaf),
    fulcrum: AutoMovieArchetypePart.use(fulcrumLeaf),
    lever: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(leverPorts, { leverGrip: leverGripSite }),
    ),
    leverArm: AutoMovieArchetypePart.use(leverArmLeaf),
    leverHandle: AutoMovieArchetypePart.use(leverHandleLeaf),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    flange: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("flange", "base"),
    ),
    column: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "columnMount"),
      AutoMovieArchetypePart.ref("column", "base"),
    ),
    spout: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("spout", "base"),
    ),
    fulcrum: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("fulcrum", "base"),
    ),
    lever: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "leverMount"),
      AutoMovieArchetypePart.ref("lever", "root"),
      [AutoMovieArchetypeMeasure.product([-1, leverStroke]), leverStroke],
    ),
    leverArm: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("lever", "origin"),
      AutoMovieArchetypePart.ref("leverArm", "base"),
    ),
    leverHandle: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("lever", "origin"),
      AutoMovieArchetypePart.ref("leverHandle", "base"),
    ),
  };

  const measures: Readonly<Record<Dimension, Measure>> = {
    height,
    baseDiameter,
    baseHeight,
    barrelDiameter,
    spoutHeight,
    spoutReach,
    spoutDrop,
    spoutDiameter,
    pivotHeight,
    fulcrumOffset,
    leverLength,
    leverDiameter,
    gripLength,
    gripDiameter,
    leverStroke,
  };
  const fixed: Partial<Record<Dimension, number>> = {};
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const key of Object.keys(measures) as Dimension[]) {
    const value = measures[key];
    if (typeof value !== "number") continue;
    fixed[key] = value;
    limits[key] = key === "leverStroke"
      ? AutoMovieArchetypeDraw.limitAngle<Dimension>(1, 85, "Lever stroke angle stays within mechanical stops.")
      : AutoMovieArchetypeDraw.limitPositive<Dimension>("m", `${key} must be positive.`);
  }
  const hasAllNumeric = Object.keys(fixed).length === Object.keys(measures).length;
  const draw = Object.keys(fixed).length === 0
    ? undefined
    : AutoMovieArchetypeDraw.draw<Dimension>({
        family: "handPump",
        units: Object.fromEntries(
          (Object.keys(fixed) as Dimension[]).map((key) => [key, HAND_PUMP_CONSTANTS.units[key]]),
        ) as Record<Dimension, (typeof HAND_PUMP_CONSTANTS.units)[Dimension]>,
        fixed,
        limits,
        ...(hasAllNumeric
          ? {
              constraints: [
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { height: 1, baseHeight: -1 },
                  minimum: 0,
                  reason: "Pump column rises above its base flange.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { height: 1, spoutHeight: -1 },
                  minimum: 0,
                  reason: "Spout joins the pump column below its top.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { spoutHeight: 1, spoutDrop: -1 },
                  minimum: 0,
                  reason: "Spout outlet clears the base plane.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { height: 1, pivotHeight: -1 },
                  minimum: 0,
                  reason: "Lever fulcrum sits within the pump column height.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { leverLength: 1, gripLength: -1 },
                  minimum: 0,
                  reason: "Grip span fits along the pump lever.",
                }),
              ],
            }
          : {}),
      });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      spout: AutoMovieArchetypePart.ref("body", "spout"),
      leverGrip: AutoMovieArchetypePart.ref("lever", "leverGrip"),
    },
    sites: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      spout: AutoMovieArchetypePart.ref("body", "spout"),
      leverGrip: AutoMovieArchetypePart.ref("lever", "leverGrip"),
    },
    controls: {
      lever: { joint: "lever" },
    },
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    ...(draw === undefined ? {} : { draw }),
  });
}
