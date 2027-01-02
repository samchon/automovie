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
import type { AutoMovieArchetypeWaterPail } from "../../../templates/props/AutoMovieArchetypeWaterPail";
import {
  WATER_PAIL_COLORS,
  WATER_PAIL_REFERENCE,
  WATER_PAIL_UNITS,
} from "./WATER_PAIL_CONSTANTS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Dimension = Exclude<AutoMovieArchetypeWaterPail.Dimension, "mass">;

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
 * Declare a tapered cylindrical water pail standing on the origin with an
 * articulated U-shaped bail handle pivoting about `+X`.
 */
export function declareWaterPailPart(
  params: AutoMovieArchetypeWaterPail.IPartParams = {},
): IAutoMoviePartAssembly {
  const ref = WATER_PAIL_REFERENCE;
  const colors = { ...WATER_PAIL_COLORS, ...params.colors };

  const height: Measure = params.height ?? ref.height;
  const topDiameter: Measure = params.topDiameter ?? ref.topDiameter;
  const bottomDiameter: Measure = params.bottomDiameter ?? ref.bottomDiameter;
  const wall: Measure = params.wall ?? ref.wall;
  const floor: Measure = params.floor ?? ref.floor;
  const bailRise: Measure = params.bailRise ?? ref.bailRise;
  const bailWireDiameter: Measure = params.bailWireDiameter ?? ref.bailWireDiameter;
  const gripLength: Measure = params.gripLength ?? ref.gripLength;
  const gripDiameter: Measure = params.gripDiameter ?? ref.gripDiameter;
  const earDrop: Measure = params.earDrop ?? ref.earDrop;
  const bailSwing: Measure = params.bailSwing ?? ref.bailSwing;

  const allocated = params.kg !== undefined;
  const bodyMatter = matterOf("steel", allocated, colors.body);
  const bailMatter = matterOf("steel", allocated, colors.bail);
  const gripMatter = matterOf("wood", allocated, colors.grip);

  const bottomR: Measure = AutoMovieArchetypeMeasure.product([0.5, bottomDiameter]);
  const topR: Measure = AutoMovieArchetypeMeasure.product([0.5, topDiameter]);
  const innerBottomR: Measure = AutoMovieArchetypeMeasure.difference(bottomR, wall);
  const innerTopR: Measure = AutoMovieArchetypeMeasure.difference(topR, wall);
  const rimMidR: Measure = AutoMovieArchetypeMeasure.difference(
    topR,
    AutoMovieArchetypeMeasure.product([0.5, wall]),
  );
  const wallHeight: Measure = AutoMovieArchetypeMeasure.difference(height, floor);

  const wireR: Measure = AutoMovieArchetypeMeasure.product([0.5, bailWireDiameter]);
  const gripR: Measure = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const earR: Measure = AutoMovieArchetypeMeasure.product([1.5, wireR]);
  const pivotY: Measure = AutoMovieArchetypeMeasure.difference(height, earDrop);
  const bailHalfSpan: Measure = AutoMovieArchetypeMeasure.sum([
    topR,
    AutoMovieArchetypeMeasure.product([2, wireR]),
  ]);
  const negBailHalfSpan: Measure = AutoMovieArchetypeMeasure.product([-1, bailHalfSpan]);
  const bailTopY: Measure = AutoMovieArchetypeMeasure.sum([pivotY, bailRise]);
  const halfGrip: Measure = AutoMovieArchetypeMeasure.product([0.5, gripLength]);
  const negHalfGrip: Measure = AutoMovieArchetypeMeasure.product([-1, halfGrip]);
  const earInnerX: Measure = innerTopR;
  const negEarInnerX: Measure = AutoMovieArchetypeMeasure.product([-1, earInnerX]);
  const bailBend: Measure = AutoMovieArchetypeMeasure.least([
    AutoMovieArchetypeMeasure.product([0.25, bailRise]),
    AutoMovieArchetypeMeasure.product([0.25, topR]),
  ]);

  const floorLeaf = AutoMovieArchetypeTurned.solid({
    matter: bodyMatter,
    stations: [
      { y: 0, radius: bottomR },
      { y: floor, radius: bottomR },
    ],
  });

  const wallLeaf = AutoMovieArchetypeTurned.solid({
    matter: bodyMatter,
    stations: [
      { y: 0, radius: bottomR, bore: innerBottomR },
      { y: wallHeight, radius: topR, bore: innerTopR },
    ],
  });

  const leftEarLeaf = AutoMovieArchetypeBar.between({
    matter: bodyMatter,
    from: [earInnerX, pivotY, 0],
    to: [bailHalfSpan, pivotY, 0],
    radius: earR,
  });

  const rightEarLeaf = AutoMovieArchetypeBar.between({
    matter: bodyMatter,
    from: [negEarInnerX, pivotY, 0],
    to: [negBailHalfSpan, pivotY, 0],
    radius: earR,
  });

  const bailWireLeaf = AutoMovieArchetypeBar.bent({
    matter: bailMatter,
    points: [
      [bailHalfSpan, pivotY, 0],
      [bailHalfSpan, bailTopY, 0],
      [negBailHalfSpan, bailTopY, 0],
      [negBailHalfSpan, pivotY, 0],
    ],
    radius: wireR,
    bendRadius: bailBend,
  });

  const bailGripLeaf = AutoMovieArchetypeBar.between({
    matter: gripMatter,
    from: [negHalfGrip, bailTopY, 0],
    to: [halfGrip, bailTopY, 0],
    radius: gripR,
    round: true,
  });

  const baseSite: Site = AutoMovieArchetypeContact.rest({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    radius: bottomR,
  });

  const insideSite: Site = AutoMovieArchetypeContact.inside({
    frame: AutoMovieArchetypeLocalFrame.facing([0, floor, 0], [0, 1, 0], [1, 0, 0]),
    radius: innerBottomR,
  });

  const mouthSite: Site = AutoMovieArchetypeContact.mouth({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
    radius: innerTopR,
  });

  const rimSite: Site = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
    radius: rimMidR,
    thickness: wall,
  });

  const gripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, bailTopY, 0], [0, 1, 0], [1, 0, 0]),
    length: gripLength,
    radius: gripR,
  });

  const hingeFrame = AutoMovieArchetypeLocalFrame.facing([0, pivotY, 0], [1, 0, 0], [0, 0, 1]);

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    wallMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, floor, 0], [0, 0, 0, 1]),
      "support",
    ),
    rim: AutoMovieArchetypeLocalFrame.port(rimSite.frame, "support"),
    inside: AutoMovieArchetypeLocalFrame.port(insideSite.frame, "support"),
    bailMount: AutoMovieArchetypeLocalFrame.port(hingeFrame, "support"),
  };

  const bailPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(hingeFrame, "base"),
    origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(bodyPorts, {
        base: baseSite,
        inside: insideSite,
        mouth: mouthSite,
        rim: rimSite,
      }),
    ),
    floor: AutoMovieArchetypePart.use(floorLeaf),
    wall: AutoMovieArchetypePart.use(wallLeaf),
    leftEar: AutoMovieArchetypePart.use(leftEarLeaf),
    rightEar: AutoMovieArchetypePart.use(rightEarLeaf),
    bail: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(bailPorts, { grip: gripSite }),
    ),
    bailWire: AutoMovieArchetypePart.use(bailWireLeaf),
    bailGrip: AutoMovieArchetypePart.use(bailGripLeaf),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    floor: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("floor", "base"),
    ),
    wall: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "wallMount"),
      AutoMovieArchetypePart.ref("wall", "base"),
    ),
    leftEar: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("leftEar", "base"),
    ),
    rightEar: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "origin"),
      AutoMovieArchetypePart.ref("rightEar", "base"),
    ),
    bail: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "bailMount"),
      AutoMovieArchetypePart.ref("bail", "root"),
      [AutoMovieArchetypeMeasure.product([-1, bailSwing]), bailSwing],
    ),
    bailWire: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("bail", "origin"),
      AutoMovieArchetypePart.ref("bailWire", "base"),
    ),
    bailGrip: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("bail", "origin"),
      AutoMovieArchetypePart.ref("bailGrip", "base"),
    ),
  };

  const measures: Readonly<Record<Dimension, Measure>> = {
    height,
    topDiameter,
    bottomDiameter,
    wall,
    floor,
    bailRise,
    bailWireDiameter,
    gripLength,
    gripDiameter,
    earDrop,
    bailSwing,
  };
  const fixed: Partial<Record<Dimension, number>> = {};
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const key of Object.keys(measures) as Dimension[]) {
    const value = measures[key];
    if (typeof value !== "number") continue;
    fixed[key] = value;
    limits[key] = key === "bailSwing"
      ? AutoMovieArchetypeDraw.limitAngle<Dimension>(1, 150, "Bail swing angle stays within rim clearance.")
      : AutoMovieArchetypeDraw.limitPositive<Dimension>("m", `${key} must be positive.`);
  }
  const hasAllNumeric = Object.keys(fixed).length === Object.keys(measures).length;
  const draw = Object.keys(fixed).length === 0
    ? undefined
    : AutoMovieArchetypeDraw.draw<Dimension>({
        family: "waterPail",
        units: Object.fromEntries(
          (Object.keys(fixed) as Dimension[]).map((key) => [key, WATER_PAIL_UNITS[key]]),
        ) as Record<Dimension, (typeof WATER_PAIL_UNITS)[Dimension]>,
        fixed,
        limits,
        ...(hasAllNumeric
          ? {
              constraints: [
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { height: 1, floor: -1 },
                  minimum: 0,
                  reason: "Pail cavity rises above its floor.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { height: 1, earDrop: -1 },
                  minimum: 0,
                  reason: "Bail ears mount above the pail base.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { topDiameter: 1, wall: -2 },
                  minimum: 0,
                  reason: "Pail wall leaves an open rim.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { bottomDiameter: 1, wall: -2 },
                  minimum: 0,
                  reason: "Pail wall leaves an inner floor.",
                }),
                AutoMovieArchetypeDraw.constraint<Dimension>({
                  terms: { topDiameter: 1, gripLength: -1 },
                  minimum: 0,
                  reason: "Bail grip sleeve fits across the pail width.",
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
      rim: AutoMovieArchetypePart.ref("body", "rim"),
      inside: AutoMovieArchetypePart.ref("body", "inside"),
      grip: AutoMovieArchetypePart.ref("bail", "grip"),
    },
    sites: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      inside: AutoMovieArchetypePart.ref("body", "inside"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      rim: AutoMovieArchetypePart.ref("body", "rim"),
      grip: AutoMovieArchetypePart.ref("bail", "grip"),
    },
    controls: {
      bail: { joint: "bail" },
    },
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    ...(draw === undefined ? {} : { draw }),
  });
}
