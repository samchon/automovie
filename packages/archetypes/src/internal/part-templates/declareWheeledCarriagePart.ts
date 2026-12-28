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
import { declareSpokedRingPart } from "./declareSpokedRingPart";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a composable wheeled carriage, cart, chariot, horse cart, limber,
 * rickshaw, wagon, wheelbarrow, shopping trolley, pram, or dragged sled.
 */
export function declareWheeledCarriagePart(params: {
  readonly kind:
    | "carriage"
    | "cart"
    | "chariot"
    | "limber"
    | "rickshaw"
    | "trolley"
    | "wagon"
    | "wheelbarrow"
    | "pram"
    | "dragged"
    | "own";
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly track?: Measure;
  readonly wheelRadius?: Measure;
  readonly wheelWidth?: Measure;
  readonly spoked?: boolean;
  readonly frontSteer?: boolean;
  readonly frontCasters?: boolean;
  readonly rearCasters?: "fixed" | "swivel";
  readonly braked?: boolean;
  readonly hood?: boolean;
  readonly chestLid?: boolean;
  readonly doors?: boolean;
  readonly singleWheel?: boolean;
  readonly material?: string;
  readonly wheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 1.4;
  const width: Measure = params.width ?? 0.9;
  const height: Measure = params.height ?? 0.7;
  const track: Measure = params.track ?? width;
  const wheelRadius: Measure = params.wheelRadius ?? 0.35;
  const wheelWidth: Measure = params.wheelWidth ?? 0.04;
  const material: string = params.material ?? "wood";

  const halfLength: Measure = scaled(0.5, length);
  const negHalfLength: Measure = scaled(-0.5, length);
  const halfTrack: Measure = scaled(0.5, track);
  const negHalfTrack: Measure = scaled(-0.5, track);
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);
  const shoulder: Measure = scaled(0.15, wheelWidth);

  const body: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "density", kgPerM3: 420 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      frontCenter: partPort([0, negHalfHeight, halfLength], "support"),
      frontLeft: partPort([halfTrack, negHalfHeight, scaled(0.35, length)], "support"),
      frontRight: partPort([negHalfTrack, negHalfHeight, scaled(0.35, length)], "support"),
      rearLeft: partPort([halfTrack, negHalfHeight, scaled(-0.35, length)], "support"),
      rearRight: partPort([negHalfTrack, negHalfHeight, scaled(-0.35, length)], "support"),
      frontBolster: partPort([0, negHalfHeight, scaled(0.35, length)], "support"),
      hoodMount: partPort([0, halfHeight, scaled(-0.25, length)], "support", PART_FRAMES.Y_TO_POS_X),
      chestMount: partPort([0, halfHeight, 0], "support", PART_FRAMES.Y_TO_POS_X),
      leftDoorMount: partPort([scaled(0.5, width), 0, 0], "support"),
      rightDoorMount: partPort([scaled(-0.5, width), 0, 0], "support", PART_FRAMES.Y_TO_NEG_Y),
      coupling: partPort([0, 0, halfLength], "both"),
    },
    sites: {
      inside: {
        frame: partFrame([0, 0, 0]),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
      seat: {
        frame: partFrame([0, scaled(0.1, height), scaled(-0.15, length)]),
        surface: { type: "rectangle", width: scaled(0.85, width), depth: 0.45 },
        material,
      },
      grip: {
        frame: partFrame([0, halfHeight, negHalfLength]),
        surface: { type: "rectangle", width: scaled(0.8, width), depth: 0.04 },
        material,
      },
      rest: {
        frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const makeWheel = (): IAutoMoviePartUse => {
    if (params.wheel !== undefined) return asPartUse(params.wheel);
    if (params.spoked) {
      return A.use(
        declareWheelModulePart({
          wheel: declareSpokedRingPart({
            outerRadius: wheelRadius,
            innerRadius: scaled(0.88, wheelRadius),
            thickness: wheelWidth,
            material,
          }),
          band: {
            radius: wheelRadius,
            interval: [shoulder, difference(wheelWidth, shoulder)],
            material: "iron",
          },
        }),
      );
    }
    return A.use(
      declareWheelModulePart({
        band: {
          radius: wheelRadius,
          interval: [shoulder, difference(wheelWidth, shoulder)],
          material: "rubber",
        },
      }),
    );
  };

  const uses: Record<string, IAutoMoviePartUse> = { body: A.use(body) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    inside: A.ref("body", "inside"),
    seat: A.ref("body", "seat"),
    grip: A.ref("body", "grip"),
    rest: A.ref("body", "rest"),
  };
  const bands: Record<string, IAutoMoviePartRef> = {};

  if (params.kind !== "dragged") {
    if (params.singleWheel) {
      uses["frontWheel"] = makeWheel();
      joins["wheelMount"] = A.fixed(A.ref("body", "frontCenter"), A.ref("frontWheel", "base"));
      controls["wheelSpin"] = A.ref("frontWheel", "spin");
      bands["frontRoad"] = A.ref("frontWheel", "road");
    } else if (params.frontCasters || params.kind === "trolley") {
      uses["frontLeft"] = A.use(declareCasterPart({ braked: false, wheelRadius }));
      uses["frontRight"] = A.use(declareCasterPart({ braked: false, wheelRadius }));
      joins["frontLeftJoin"] = A.fixed(A.ref("body", "frontLeft"), A.ref("frontLeft", "base"));
      joins["frontRightJoin"] = A.fixed(A.ref("body", "frontRight"), A.ref("frontRight", "base"));
      controls["frontLeftSwivel"] = A.ref("frontLeft", "swivel");
      controls["frontLeftSpin"] = A.ref("frontLeft", "roll");
      controls["frontRightSwivel"] = A.ref("frontRight", "swivel");
      controls["frontRightSpin"] = A.ref("frontRight", "roll");
      bands["frontLeftRoad"] = A.ref("frontLeft", "road");
      bands["frontRightRoad"] = A.ref("frontRight", "road");

      if (params.rearCasters === "swivel") {
        uses["rearLeft"] = A.use(declareCasterPart({ braked: params.braked ?? false, wheelRadius }));
        uses["rearRight"] = A.use(declareCasterPart({ braked: params.braked ?? false, wheelRadius }));
        joins["rearLeftJoin"] = A.fixed(A.ref("body", "rearLeft"), A.ref("rearLeft", "base"));
        joins["rearRightJoin"] = A.fixed(A.ref("body", "rearRight"), A.ref("rearRight", "base"));
        controls["rearLeftSwivel"] = A.ref("rearLeft", "swivel");
        controls["rearLeftSpin"] = A.ref("rearLeft", "roll");
        controls["rearRightSwivel"] = A.ref("rearRight", "swivel");
        controls["rearRightSpin"] = A.ref("rearRight", "roll");
        bands["rearLeftRoad"] = A.ref("rearLeft", "road");
        bands["rearRightRoad"] = A.ref("rearRight", "road");
      } else {
        uses["rearLeft"] = makeWheel();
        uses["rearRight"] = makeWheel();
        joins["rearLeftJoin"] = A.fixed(A.ref("body", "rearLeft"), A.ref("rearLeft", "base"));
        joins["rearRightJoin"] = A.fixed(A.ref("body", "rearRight"), A.ref("rearRight", "base"));
        controls["rearLeftSpin"] = A.ref("rearLeft", "spin");
        controls["rearRightSpin"] = A.ref("rearRight", "spin");
        bands["rearLeftRoad"] = A.ref("rearLeft", "road");
        bands["rearRightRoad"] = A.ref("rearRight", "road");
      }
    } else if (params.frontSteer) {
      const bolster = A.frame({
        kingpin: partPort([0, 0, 0], "base"),
        left: partPort([halfTrack, 0, 0], "support"),
        right: partPort([negHalfTrack, 0, 0], "support"),
        drawbar: partPort([0, 0, scaled(0.2, length)], "support", PART_FRAMES.Y_TO_POS_X),
      });
      const drawbarLeaf: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: { type: "box", width: 0.08, height: 0.08, depth: 1.4 },
          material,
          weight: { type: "measured", kg: 8 },
        },
        ports: { pivot: partPort([0, 0, -0.7], "base", PART_FRAMES.Y_TO_POS_X) },
      });
      uses["bolster"] = A.use(bolster);
      uses["drawbar"] = A.use(drawbarLeaf);
      uses["frontLeft"] = makeWheel();
      uses["frontRight"] = makeWheel();
      uses["rearLeft"] = makeWheel();
      uses["rearRight"] = makeWheel();
      joins["frontAxle"] = A.hinge(A.ref("body", "frontBolster"), A.ref("bolster", "kingpin"), [-45, 45]);
      joins["drawbarPitch"] = A.hinge(A.ref("bolster", "drawbar"), A.ref("drawbar", "pivot"), [-25, 35]);
      joins["frontLeftJoin"] = A.fixed(A.ref("bolster", "left"), A.ref("frontLeft", "base"));
      joins["frontRightJoin"] = A.fixed(A.ref("bolster", "right"), A.ref("frontRight", "base"));
      joins["rearLeftJoin"] = A.fixed(A.ref("body", "rearLeft"), A.ref("rearLeft", "base"));
      joins["rearRightJoin"] = A.fixed(A.ref("body", "rearRight"), A.ref("rearRight", "base"));
      controls["frontAxle"] = { joint: "frontAxle" };
      controls["drawbarPitch"] = { joint: "drawbarPitch" };
      controls["frontLeftSpin"] = A.ref("frontLeft", "spin");
      controls["frontRightSpin"] = A.ref("frontRight", "spin");
      controls["rearLeftSpin"] = A.ref("rearLeft", "spin");
      controls["rearRightSpin"] = A.ref("rearRight", "spin");
      bands["frontLeftRoad"] = A.ref("frontLeft", "road");
      bands["frontRightRoad"] = A.ref("frontRight", "road");
      bands["rearLeftRoad"] = A.ref("rearLeft", "road");
      bands["rearRightRoad"] = A.ref("rearRight", "road");
    } else {
      uses["leftWheel"] = makeWheel();
      uses["rightWheel"] = makeWheel();
      joins["leftJoin"] = A.fixed(A.ref("body", "rearLeft"), A.ref("leftWheel", "base"));
      joins["rightJoin"] = A.fixed(A.ref("body", "rearRight"), A.ref("rightWheel", "base"));
      controls["leftSpin"] = A.ref("leftWheel", "spin");
      controls["rightSpin"] = A.ref("rightWheel", "spin");
      bands["leftRoad"] = A.ref("leftWheel", "road");
      bands["rightRoad"] = A.ref("rightWheel", "road");
    }
  }

  if (params.hood) {
    const canopy: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: 0.04, depth: scaled(0.5, length) },
        material: "fabric",
        weight: { type: "measured", kg: 1.5 },
      },
      ports: { pivot: partPort([0, 0, scaled(-0.25, length)], "base", PART_FRAMES.Y_TO_POS_X) },
    });
    uses["hood"] = A.use(canopy);
    joins["hoodFold"] = A.hinge(A.ref("body", "hoodMount"), A.ref("hood", "pivot"), [0, 90]);
    controls["hoodFold"] = { joint: "hoodFold" };
  }

  if (params.chestLid) {
    const lid: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: 0.04, depth: scaled(0.55, length) },
        material,
        weight: { type: "measured", kg: 6 },
      },
      ports: { hinge: partPort([0, 0, scaled(-0.275, length)], "base", PART_FRAMES.Y_TO_POS_X) },
    });
    uses["chestLid"] = A.use(lid);
    joins["chest"] = A.hinge(A.ref("body", "chestMount"), A.ref("chestLid", "hinge"), [0, 105]);
    controls["chest"] = { joint: "chest" };
  }

  if (params.doors) {
    const sideDoor = (side: "left" | "right"): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.04, height: scaled(0.85, height), depth: 0.65 },
          material,
          weight: { type: "measured", kg: 7 },
        },
        ports: {
          hinge: partPort(
            [0, 0, 0.325],
            "base",
            side === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
          ),
        },
      });
    uses["leftDoor"] = A.use(sideDoor("left"));
    uses["rightDoor"] = A.use(sideDoor("right"));
    joins["leftDoor"] = A.hinge(A.ref("body", "leftDoorMount"), A.ref("leftDoor", "hinge"), [0, 110]);
    joins["rightDoor"] = A.hinge(A.ref("body", "rightDoorMount"), A.ref("rightDoor", "hinge"), [0, 110]);
    controls["leftDoor"] = { joint: "leftDoor" };
    controls["rightDoor"] = { joint: "rightDoor" };
  }

  return A.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: A.ref("body", "base"),
      coupling: A.ref("body", "coupling"),
    },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(params.braked && "rearLeft" in uses && "rearRight" in uses
      ? {
          rig: {
            channels: [
              { id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
            ],
          },
        }
      : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
