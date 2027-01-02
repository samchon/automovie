import { HAIR_CARE_REFERENCE } from "./HAIR_CARE_REFERENCE";
import { HAIR_CARE_PADDLE_BUILD } from "./HAIR_CARE_PADDLE_BUILD";
import { HAIR_CARE_ROUND_BUILD } from "./HAIR_CARE_ROUND_BUILD";
import { HAIR_CARE_DRYER_BUILD } from "./HAIR_CARE_DRYER_BUILD";
import { HAIR_CARE_COLORS } from "./HAIR_CARE_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeHairCare } from "../../../templates/props/AutoMovieArchetypeHairCare";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const BRISTLES = { radius: 0.001, field: [5, 7, 9, 9, 9, 7, 5] as const, rings: 8, round: 12 } as const;
const HOLLOW = { moulding: 500, barrel: 300, motor: 1400 } as const;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  density?: number,
) {
  if (allocated) return { ...AutoMovieArchetypeMatter.shared(kind), color };
  if (density !== undefined) return { material: kind, color, weight: { type: "density" as const, kgPerM3: density } };
  return { ...AutoMovieArchetypeMatter.weighed(kind), color };
}

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** Declare a paddle/round hairbrush or pistol-grip hairdryer on the origin. */
export function declareHairCarePart(
  params: AutoMovieArchetypeHairCare.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHairCare.REFERENCE = HAIR_CARE_REFERENCE;
  const builds: {
    readonly paddle: AutoMovieArchetypeHairCare.IPaddleBuild;
    readonly round: AutoMovieArchetypeHairCare.IRoundBuild;
    readonly dryer: AutoMovieArchetypeHairCare.IDryerBuild;
  } = { paddle: HAIR_CARE_PADDLE_BUILD, round: HAIR_CARE_ROUND_BUILD, dryer: HAIR_CARE_DRYER_BUILD };
  const defaultColors: typeof AutoMovieArchetypeHairCare.COLORS = HAIR_CARE_COLORS;
  if (params.kind === "hairdryer") {
    const ref = reference.hairdryer;
    const form = { ...builds.dryer, ...params.build };
    const colors = { ...defaultColors.hairdryer, ...params.colors };
    const bodyLength: Measure = params.bodyLength ?? ref.bodyLength;
    const nozzleLength: Measure = params.nozzleLength ?? ref.nozzleLength;
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleWidth: Measure = params.handleWidth ?? ref.handleWidth;
    const handleDepth: Measure = params.handleDepth ?? ref.handleDepth;
    const travel: Measure = params.switchTravel ?? ref.switchTravel;
    const bodyR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.bodyDiameter ?? ref.bodyDiameter]);
    const nozzleR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.nozzleDiameter ?? ref.nozzleDiameter]);
    const axisY: Measure = AutoMovieArchetypeMeasure.sum([handleLength, bodyR]);
    const backZ: Measure = params.handleSetback ?? AutoMovieArchetypeMeasure.product([0.3, bodyLength]);
    const frontZ: Measure = AutoMovieArchetypeMeasure.sum([backZ, AutoMovieArchetypeMeasure.product([0.5, handleDepth])]);
    const grilleZ: Measure = AutoMovieArchetypeMeasure.product([form.grilleBack, bodyLength]);
    const motorLen: Measure = AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.difference(form.motorEnd, form.grilleBack),
      bodyLength,
    ]);
    const ringR: Measure = AutoMovieArchetypeMeasure.product([form.grilleRing, bodyR]);
    const wireR: Measure = AutoMovieArchetypeMeasure.product([form.grilleWire, bodyR]);
    const spokeLen: Measure = AutoMovieArchetypeMeasure.product([form.grilleReach, bodyR]);
    const spokeR: Measure = AutoMovieArchetypeMeasure.product([form.spokeWire, bodyR]);
    const handleTall: Measure = AutoMovieArchetypeMeasure.sum([handleLength, AutoMovieArchetypeMeasure.product([form.root, bodyR])]);
    const switchAt: Measure = AutoMovieArchetypeMeasure.product([form.switchPlace, handleLength]);
    const swW: Measure = AutoMovieArchetypeMeasure.product([form.switchWidth, handleWidth]);
    const swH: Measure = AutoMovieArchetypeMeasure.product([form.switchHeight, handleLength]);
    const swD: Measure = AutoMovieArchetypeMeasure.product([form.switchDepth, handleDepth]);
    const faceZ: Measure = AutoMovieArchetypeMeasure.sum([frontZ, swD]);
    const authored: boolean =
      params.bodyDiameter !== undefined ||
      params.bodyLength !== undefined ||
      params.nozzleDiameter !== undefined ||
      params.nozzleLength !== undefined ||
      params.handleLength !== undefined ||
      params.handleWidth !== undefined ||
      params.handleDepth !== undefined ||
      params.build !== undefined ||
      params.motorMass !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const shell = matterOf("plastic", allocated, colors.body);
    const darkPlastic = matterOf("plastic", allocated, colors.dark);
    const steel = matterOf("steel", allocated, colors.dark);
    const motorMatter =
      params.motorMass !== undefined
        ? AutoMovieArchetypeMatter.measured({ material: "steel", color: colors.dark, kg: params.motorMass })
        : matterOf("steel", allocated, colors.dark, HOLLOW.motor);

    const housing: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: shell,
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.product([form.intake, bodyR]), bore: AutoMovieArchetypeMeasure.product([form.intakeBore, bodyR]) },
        { y: AutoMovieArchetypeMeasure.product([form.shoulder, bodyLength]), radius: bodyR, bore: AutoMovieArchetypeMeasure.product([form.bore, bodyR]) },
        { y: AutoMovieArchetypeMeasure.product([form.narrowing, bodyLength]), radius: bodyR, bore: AutoMovieArchetypeMeasure.product([form.bore, bodyR]) },
        { y: bodyLength, radius: nozzleR, bore: AutoMovieArchetypeMeasure.product([form.nozzleBore, nozzleR]) },
      ],
    });
    const nozzle: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: darkPlastic,
        stations: [
          { y: 0, radius: nozzleR, bore: AutoMovieArchetypeMeasure.product([form.nozzleBore, nozzleR]) },
          { y: nozzleLength, radius: AutoMovieArchetypeMeasure.product([form.tip, nozzleR]), bore: AutoMovieArchetypeMeasure.product([form.tipBore, nozzleR]) },
        ],
      }),
      sites: {
        nozzle: site([0, nozzleLength, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: AutoMovieArchetypeMeasure.product([form.tipBore, nozzleR]) }, "plastic"),
      },
    };
    const motorLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: motorMatter,
      length: motorLen,
      radius: AutoMovieArchetypeMeasure.product([form.motor, bodyR]),
    });
    const grilleRing: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.torus({
      matter: steel,
      radius: ringR,
      tube: wireR,
      sides: 6,
    });
    const spokeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: steel,
      from: [0, 0, 0],
      to: [spokeLen, 0, 0],
      radius: spokeR,
    });
    const handleLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: shell,
        width: handleWidth,
        height: handleTall,
        depth: handleDepth,
        drawing: AutoMovieArchetypeFinish.eased({ edge: form.corner }),
      }),
      sites: {
        grip: site(
          [0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, handleLength]), AutoMovieArchetypeMeasure.product([0.5, handleTall])), 0],
          [0, 0, -1],
          [0, 1, 0],
          { type: "span", length: handleLength, radius: AutoMovieArchetypeMeasure.product([0.5, handleDepth]) },
          "plastic",
        ),
        cordTail: site([0, AutoMovieArchetypeMeasure.product([-0.5, handleTall]), 0], [0, -1, 0], [1, 0, 0], { type: "point" }, "plastic"),
      },
    };
    const switchLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: matterOf("plastic", allocated, colors.switch),
        width: swW,
        height: swH,
        depth: swD,
        drawing: AutoMovieArchetypeFinish.eased({ edge: 0.2 }),
      }),
      sites: {
        powerSwitchPush: site([0, 0, AutoMovieArchetypeMeasure.product([0.5, swD])], [0, 0, 1], [0, 1, 0], { type: "rectangle", width: swH, depth: swW }, "plastic"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      bodyMount: { accepts: "support", frame: { type: "facing", xyz: [0, axisY, 0], out: [0, 0, 1], along: [1, 0, 0] } },
      nozzleMount: { accepts: "support", frame: { type: "facing", xyz: [0, axisY, bodyLength], out: [0, 0, 1], along: [1, 0, 0] } },
      motorMount: { accepts: "support", frame: { type: "facing", xyz: [0, axisY, grilleZ], out: [0, 0, 1], along: [1, 0, 0] } },
      grilleMount: { accepts: "support", frame: { type: "facing", xyz: [0, axisY, grilleZ], out: [0, 0, 1], along: [1, 0, 0] } },
      handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, backZ], out: [0, 1, 0], along: [1, 0, 0] } },
      switchMount: { accepts: "support", frame: { type: "facing", xyz: [0, switchAt, faceZ], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        housing: AutoMovieArchetypePart.use(housing),
        nozzle: AutoMovieArchetypePart.use(nozzle),
        motor: AutoMovieArchetypePart.use(motorLeaf),
        grilleRing: AutoMovieArchetypePart.use(grilleRing),
        spokes: AutoMovieArchetypePart.use(spokeLeaf, {
          course: { shape: { type: "circle" }, count: form.spokes, least: 0 },
        }),
        handle: AutoMovieArchetypePart.use(handleLeaf),
        switchKey: AutoMovieArchetypePart.use(switchLeaf),
      },
      joins: {
        housing: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bodyMount"), AutoMovieArchetypePart.ref("housing", "base")),
        nozzle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "nozzleMount"), AutoMovieArchetypePart.ref("nozzle", "base")),
        motor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "motorMount"), AutoMovieArchetypePart.ref("motor", "base")),
        grilleRing: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "grilleMount"), AutoMovieArchetypePart.ref("grilleRing", "base")),
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
        powerSwitch: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "switchMount"), AutoMovieArchetypePart.ref("switchKey", "base"), [0, travel]),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { powerSwitch: { joint: "powerSwitch" } },
      sites: {
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        powerSwitchPush: AutoMovieArchetypePart.ref("switchKey", "powerSwitchPush"),
        nozzle: AutoMovieArchetypePart.ref("nozzle", "nozzle"),
        cordTail: AutoMovieArchetypePart.ref("handle", "cordTail"),
      },
    });
  }

  if (params.head === "round") {
    const ref = reference.round;
    const form = { ...builds.round, ...params.build };
    const colors = { ...defaultColors.round, ...params.colors };
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleWidth: Measure = params.handleWidth ?? ref.handleWidth;
    const handleThickness: Measure = params.handleThickness ?? ref.handleThickness;
    const headLength: Measure = params.headLength ?? ref.headLength;
    const headWidth: Measure = params.headWidth ?? ref.headWidth;
    const bristleLength: Measure = params.bristleLength ?? ref.bristleLength;
    const rings: number = params.rings ?? BRISTLES.rings;
    const around: number = params.ringBristles ?? BRISTLES.round;
    const pin: Measure = params.bristleRadius ?? BRISTLES.radius;
    const barrelR: Measure = AutoMovieArchetypeMeasure.product([0.5, headWidth]);
    const rootR: Measure = AutoMovieArchetypeMeasure.product([form.root, barrelR]);
    const reachR: Measure = AutoMovieArchetypeMeasure.sum([barrelR, bristleLength]);
    const halfThick: Measure = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
    const span: Measure = AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.difference(form.last, form.first),
      headLength,
    ]);
    const centreZ: Measure = AutoMovieArchetypeMeasure.sum([
      handleLength,
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([form.first, form.last]), headLength]),
    ]);
    const authored: boolean =
      params.handleLength !== undefined ||
      params.handleWidth !== undefined ||
      params.handleThickness !== undefined ||
      params.headLength !== undefined ||
      params.headWidth !== undefined ||
      params.bristleLength !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const handle: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: matterOf("plastic", allocated, colors.handle, HOLLOW.moulding),
        width: handleWidth,
        height: handleThickness,
        depth: handleLength,
        drawing: AutoMovieArchetypeFinish.eased({ edge: 0.3 }),
      }),
      sites: {
        grip: site([0, 0, 0], [0, 1, 0], [0, 0, 1], { type: "span", length: handleLength, radius: halfThick }, "plastic"),
      },
    };
    const barrel: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: matterOf("wood", allocated, colors.barrel, HOLLOW.barrel),
      stations: [
        { y: 0, radius: barrelR },
        { y: headLength, radius: barrelR },
      ],
    });
    const bristleDraw: NonNullable<IAutoMoviePartLeaf["drawing"]> = {
      type: "finish",
      bodies: [
        {
          at: { y: [0, AutoMovieArchetypeMeasure.product([-0.5, span])] },
          repeat: { type: "row", count: rings, step: { y: [0, rings > 1 ? AutoMovieArchetypeMeasure.ratio(span, rings - 1) : 0] } },
          form: {
            type: "finish",
            bodies: [
              {
                size: { x: [0, pin], y: [0, pin], z: [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(reachR, rootR)])] },
                form: { type: "block", unit: "x", edge: 0.3, cut: true },
                at: { z: [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([rootR, reachR])])] },
                repeat: { type: "round", count: around },
              },
            ],
          },
        },
      ],
    };
    const bristles: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: matterOf("plastic", allocated, colors.bristle),
        stations: [
          { y: 0, radius: reachR, bore: rootR },
          { y: span, radius: reachR, bore: rootR },
        ],
        ...(Number.isSafeInteger(rings) && rings > 0 && Number.isSafeInteger(around) && around > 0
          ? { drawing: bristleDraw }
          : {}),
      }),
      sites: {
        bristleFace: site([0, AutoMovieArchetypeMeasure.product([0.5, span]), reachR], [0, 0, 1], [1, 0, 0], { type: "rectangle", width: headWidth, depth: span }, "plastic"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([0.5, handleLength])], out: [0, 1, 0], along: [1, 0, 0] } },
      barrelMount: { accepts: "support", frame: { type: "facing", xyz: [0, reachR, handleLength], out: [0, 0, 1], along: [1, 0, 0] } },
      bristleMount: { accepts: "support", frame: { type: "facing", xyz: [0, reachR, AutoMovieArchetypeMeasure.difference(centreZ, AutoMovieArchetypeMeasure.product([0.5, span]))], out: [0, 0, 1], along: [1, 0, 0] } },
    });
    const roundDraw = AutoMovieArchetypeDraw.draw<"rings" | "ringBristles">({
      family: "hairCare",
      units: { rings: "", ringBristles: "" },
      fixed: { rings, ringBristles: around },
      limits: {
        rings: AutoMovieArchetypeDraw.limitCount(1, "Round hairbrush has at least one bristle ring."),
        ringBristles: AutoMovieArchetypeDraw.limitCount(1, "Each bristle ring has at least one bristle."),
      },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      draw: roundDraw,
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        handle: AutoMovieArchetypePart.use(handle),
        barrel: AutoMovieArchetypePart.use(barrel),
        bristles: AutoMovieArchetypePart.use(bristles),
      },
      joins: {
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
        barrel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "barrelMount"), AutoMovieArchetypePart.ref("barrel", "base")),
        bristles: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bristleMount"), AutoMovieArchetypePart.ref("bristles", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        bristleFace: AutoMovieArchetypePart.ref("bristles", "bristleFace"),
      },
    });
  }

  // Default: paddle hairbrush.
  const ref = reference.hairbrush;
  const form = { ...builds.paddle, ...params.build };
  const colors = { ...defaultColors.paddle, ...params.colors };
  const handleLength: Measure = params.handleLength ?? ref.handleLength;
  const handleWidth: Measure = params.handleWidth ?? ref.handleWidth;
  const handleThickness: Measure = params.handleThickness ?? ref.handleThickness;
  const headLength: Measure = params.headLength ?? ref.headLength;
  const headWidth: Measure = params.headWidth ?? ref.headWidth;
  const headThickness: Measure = params.headThickness ?? ref.headThickness;
  const bristleLength: Measure = params.bristleLength ?? ref.bristleLength;
  const pin: Measure = params.bristleRadius ?? BRISTLES.radius;
  const dome: Measure = AutoMovieArchetypeMeasure.product([form.dome, headThickness]);
  const tall: Measure = AutoMovieArchetypeMeasure.sum([dome, bristleLength, pin]);
  const neck: Measure = AutoMovieArchetypeMeasure.sum([handleLength, AutoMovieArchetypeMeasure.product([form.neck, headLength])]);
  const halfHandleThick: Measure = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
  const halfHeadThick: Measure = AutoMovieArchetypeMeasure.product([0.5, headThickness]);
  const axisY: Measure = AutoMovieArchetypeMeasure.greatest([halfHandleThick, halfHeadThick]);
  const seatY: Measure = AutoMovieArchetypeMeasure.sum([axisY, halfHeadThick]);
  const middleZ: Measure = AutoMovieArchetypeMeasure.sum([handleLength, AutoMovieArchetypeMeasure.product([0.5, headLength])]);
  const authored: boolean =
    params.handleLength !== undefined ||
    params.handleWidth !== undefined ||
    params.handleThickness !== undefined ||
    params.headLength !== undefined ||
    params.headWidth !== undefined ||
    params.headThickness !== undefined ||
    params.bristleLength !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const moulded = matterOf("plastic", allocated, colors.handle, HOLLOW.moulding);

  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: moulded,
      width: handleWidth,
      height: handleThickness,
      depth: neck,
      drawing: AutoMovieArchetypeFinish.eased({ edge: 0.3 }),
    }),
    sites: {
      grip: site([0, 0, 0], [0, 1, 0], [0, 0, 1], { type: "span", length: handleLength, radius: halfHandleThick }, "plastic"),
    },
  };
  const head: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf("plastic", allocated, colors.head, HOLLOW.moulding),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, headWidth]) },
      { y: headThickness, radius: AutoMovieArchetypeMeasure.product([0.5, headWidth]) },
    ],
  });
  const cushion: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.ball({
    matter: matterOf("rubber", allocated, colors.cushion),
    radius: AutoMovieArchetypeMeasure.product([0.5, form.cushion, headWidth]),
    by: "middle",
  });
  const field: readonly number[] = params.bristleField ?? BRISTLES.field;
  const spacing: Measure = params.bristleSpacing ?? AutoMovieArchetypeMeasure.product([0.08, headLength]);
  const paddleDraw: NonNullable<IAutoMoviePartLeaf["drawing"]> = {
    type: "finish",
    bodies: field.map((count, index) => {
      const share: Measure =
        field.length > 1
          ? AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.ratio(index, field.length - 1), 0.5)
          : 0;
      const x: Measure = AutoMovieArchetypeMeasure.product([form.field, share, headWidth]);
      const startY: Measure = AutoMovieArchetypeMeasure.product([
        -0.5,
        AutoMovieArchetypeMeasure.difference(count, 1),
        spacing,
      ]);
      return {
        size: { x: [0, pin], y: [0, pin], z: [0, AutoMovieArchetypeMeasure.product([0.5, tall])] },
        form: { type: "block", unit: "x", edge: 0.3, cut: true },
        at: { x: [0, x], y: [0, startY] },
        repeat: { type: "row", count, step: { y: [0, spacing] } },
      };
    }),
  };
  const bristles: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: matterOf("plastic", allocated, colors.bristle),
      width: AutoMovieArchetypeMeasure.product([form.field, headWidth]),
      height: tall,
      depth: AutoMovieArchetypeMeasure.product([form.face, headLength]),
      ...(field.length > 0 ? { drawing: paddleDraw } : {}),
    }),
    sites: {
      bristleFace: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, tall]), 0],
        [0, 1, 0],
        [1, 0, 0],
        {
          type: "rectangle",
          width: AutoMovieArchetypeMeasure.product([form.field, headWidth]),
          depth: AutoMovieArchetypeMeasure.product([form.face, headLength]),
        },
        "plastic",
      ),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(axisY, halfHandleThick), AutoMovieArchetypeMeasure.product([0.5, neck])], out: [0, 1, 0], along: [1, 0, 0] } },
    headMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(axisY, halfHeadThick), middleZ], out: [0, 1, 0], along: [1, 0, 0] } },
    cushionMount: { accepts: "support", frame: { type: "facing", xyz: [0, seatY, middleZ], out: [0, 1, 0], along: [1, 0, 0] } },
    bristleMount: { accepts: "support", frame: { type: "facing", xyz: [0, seatY, middleZ], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      handle: AutoMovieArchetypePart.use(handle),
      head: AutoMovieArchetypePart.use(head),
      cushion: AutoMovieArchetypePart.use(cushion),
      bristles: AutoMovieArchetypePart.use(bristles),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      cushion: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "cushionMount"), AutoMovieArchetypePart.ref("cushion", "base")),
      bristles: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bristleMount"), AutoMovieArchetypePart.ref("bristles", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      bristleFace: AutoMovieArchetypePart.ref("bristles", "bristleFace"),
    },
  });
}
