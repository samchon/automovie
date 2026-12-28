import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareCasterPart } from "./declareCasterPart";
import { declareTyrePart } from "./declareTyrePart";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a wheelchair assembly with rear drive wheels, independent swivel casters,
 * wheel-lock channels preserving spin coordinates, and optional armrests and footplates.
 */
export function declareWheelchairPart(params: {
  readonly kind?: "selfPropelled" | "transport";
  readonly seatWidth?: Measure;
  readonly seatDepth?: Measure;
  readonly seatHeight?: Measure;
  readonly rearWheelRadius?: Measure;
  readonly handrims?: boolean;
  readonly wheelLocks?: boolean;
  readonly removableArmrests?: boolean;
  readonly swingAwayFootplates?: boolean;
  readonly leftWheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly rightWheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const kind = params.kind ?? "selfPropelled";
  const seatWidth: Measure = params.seatWidth ?? 0.46;
  const seatDepth: Measure = params.seatDepth ?? 0.42;
  const seatHeight: Measure = params.seatHeight ?? 0.49;
  const rearWheelRadius: Measure =
    params.rearWheelRadius ?? (kind === "selfPropelled" ? 0.305 : 0.15);
  const halfSeatWidth: Measure = scaled(0.5, seatWidth);
  const negHalfSeatWidth: Measure = scaled(-0.5, seatWidth);

  const frameLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: seatWidth, height: 0.06, depth: seatDepth },
      material: "aluminum",
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: 8.5 },
    },
    ports: {
      base: partPort([0, scaled(-1, seatHeight), 0], "base"),
      leftRearAxle: partPort([halfSeatWidth, difference(rearWheelRadius, seatHeight), -0.06], "support", PART_FRAMES.Y_TO_POS_X),
      rightRearAxle: partPort([negHalfSeatWidth, difference(rearWheelRadius, seatHeight), -0.06], "support", PART_FRAMES.Y_TO_NEG_X),
      leftCasterMount: partPort([halfSeatWidth, -0.26, 0.22], "support"),
      rightCasterMount: partPort([negHalfSeatWidth, -0.26, 0.22], "support"),
      leftFootMount: partPort([halfSeatWidth, -0.34, 0.28], "support"),
      rightFootMount: partPort([negHalfSeatWidth, -0.34, 0.28], "support", PART_FRAMES.Y_TO_NEG_Y),
    },
    sites: {
      seat: {
        frame: partFrame([0, 0.03, scaled(0.5, seatDepth)]),
        surface: { type: "rectangle", width: seatWidth, depth: seatDepth },
        material: "fabric",
      },
      leftGrip: {
        frame: partFrame([halfSeatWidth, 0.42, -0.25], PART_FRAMES.Y_TO_NEG_Z),
        surface: { type: "round", radius: 0.016, thickness: 0.12 },
        material: "rubber",
      },
      rightGrip: {
        frame: partFrame([negHalfSeatWidth, 0.42, -0.25], PART_FRAMES.Y_TO_NEG_Z),
        surface: { type: "round", radius: 0.016, thickness: 0.12 },
        material: "rubber",
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const makeRearWheel = (): IAutoMoviePartAssembly =>
    declareWheelModulePart({
      wheel: declareTyrePart({
        radius: rearWheelRadius,
        width: 0.032,
        boreRadius: 0.012,
        material: "rubber",
        weight: { type: "measured", kg: 1.8 },
      }),
      band: {
        radius: rearWheelRadius,
        interval: [0.004, 0.028],
        material: "rubber",
      },
    });

  const uses: Record<string, IAutoMoviePartUse> = {
    frame: A.use(frameLeaf),
    leftWheel:
      params.leftWheel !== undefined
        ? asPartUse(params.leftWheel)
        : A.use(makeRearWheel()),
    rightWheel:
      params.rightWheel !== undefined
        ? asPartUse(params.rightWheel)
        : A.use(makeRearWheel()),
    leftCaster: A.use(declareCasterPart({ wheelRadius: 0.09, wheelWidth: 0.025, braked: false })),
    rightCaster: A.use(declareCasterPart({ wheelRadius: 0.09, wheelWidth: 0.025, braked: false })),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    leftWheelJoin: A.fixed(A.ref("frame", "leftRearAxle"), A.ref("leftWheel", "base")),
    rightWheelJoin: A.fixed(A.ref("frame", "rightRearAxle"), A.ref("rightWheel", "base")),
    leftCasterJoin: A.fixed(A.ref("frame", "leftCasterMount"), A.ref("leftCaster", "base")),
    rightCasterJoin: A.fixed(A.ref("frame", "rightCasterMount"), A.ref("rightCaster", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    leftSpin: A.ref("leftWheel", "spin"),
    rightSpin: A.ref("rightWheel", "spin"),
    leftCasterSwivel: A.ref("leftCaster", "swivel"),
    leftCasterSpin: A.ref("leftCaster", "roll"),
    rightCasterSwivel: A.ref("rightCaster", "swivel"),
    rightCasterSpin: A.ref("rightCaster", "roll"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    seat: A.ref("frame", "seat"),
    leftGrip: A.ref("frame", "leftGrip"),
    rightGrip: A.ref("frame", "rightGrip"),
  };

  if (params.swingAwayFootplates) {
    const plate = (side: "left" | "right"): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.16, height: 0.02, depth: 0.18 },
          material: "plastic",
          weight: { type: "measured", kg: 0.5 },
        },
        ports: {
          hinge: partPort(
            [side === "left" ? 0.08 : -0.08, 0, 0],
            "base",
            side === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
          ),
        },
        sites: {
          footplate: {
            frame: partFrame([0, 0.01, 0]),
            surface: { type: "rectangle", width: 0.16, depth: 0.18 },
            material: "plastic",
          },
        },
      });
    uses["leftFootplate"] = A.use(plate("left"));
    uses["rightFootplate"] = A.use(plate("right"));
    joins["footplateHingeLeft"] = A.hinge(A.ref("frame", "leftFootMount"), A.ref("leftFootplate", "hinge"), [0, 90]);
    joins["footplateHingeRight"] = A.hinge(A.ref("frame", "rightFootMount"), A.ref("rightFootplate", "hinge"), [0, 90]);
    controls["footplateHingeLeft"] = { joint: "footplateHingeLeft" };
    controls["footplateHingeRight"] = { joint: "footplateHingeRight" };
    sites["leftFootplate"] = A.ref("leftFootplate", "footplate");
    sites["rightFootplate"] = A.ref("rightFootplate", "footplate");
  }

  const channels: {
    readonly id: string;
    readonly unit: "share";
    readonly range: { readonly least: number; readonly most: number };
    readonly rest: number;
  }[] = [];
  if (params.wheelLocks !== false) {
    channels.push(
      { id: "leftWheelLock", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      { id: "rightWheelLock", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    );
    controls["leftWheelLock"] = { channel: "leftWheelLock" };
    controls["rightWheelLock"] = { channel: "rightWheelLock" };
  }
  if (params.removableArmrests) {
    channels.push(
      { id: "leftArmRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      { id: "rightArmRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    );
    controls["leftArmRelease"] = { channel: "leftArmRelease" };
    controls["rightArmRelease"] = { channel: "rightArmRelease" };
  }

  return A.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: A.ref("frame", "base") },
    controls,
    sites,
    bands: {
      leftRoad: A.ref("leftWheel", "road"),
      rightRoad: A.ref("rightWheel", "road"),
      leftCasterRoad: A.ref("leftCaster", "road"),
      rightCasterRoad: A.ref("rightCaster", "road"),
    },
    ...(channels.length > 0 ? { rig: { channels } } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
