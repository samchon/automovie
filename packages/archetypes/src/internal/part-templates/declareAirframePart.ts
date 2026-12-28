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
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a pure reusable airframe part (fixed-wing aircraft, helicopter, or spacecraft)
 * with articulated flight controls, doors/hatches, optional landing gear modules and crew sites.
 */
export function declareAirframePart(params: {
  readonly kind: "aircraft" | "helicopter" | "spacecraft";
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly material?: string;
  readonly totalKg?: number;
  readonly walkway?: boolean;
  readonly engines?: boolean;
  readonly noseGear?: IAutoMoviePart | IAutoMoviePartUse;
  readonly leftGear?: IAutoMoviePart | IAutoMoviePartUse;
  readonly rightGear?: IAutoMoviePart | IAutoMoviePartUse;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const material: string = params.material ?? "aluminum";
  const length: Measure =
    params.length ??
    (params.kind === "aircraft" ? 8.2 : params.kind === "helicopter" ? 10.5 : 5.4);
  const width: Measure =
    params.width ??
    (params.kind === "aircraft" ? 10.8 : params.kind === "helicopter" ? 2.2 : 3.6);
  const height: Measure =
    params.height ??
    (params.kind === "aircraft" ? 2.6 : params.kind === "helicopter" ? 3.1 : 3.2);

  const halfLength: Measure = scaled(0.5, length);
  const negHalfLength: Measure = scaled(-0.5, length);
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);

  const hull: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: scaled(0.25, width), height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "density", kgPerM3: 280 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      nose: partPort([0, 0, halfLength], "support", PART_FRAMES.Y_TO_POS_Z),
      tail: partPort([0, 0, negHalfLength], "support"),
      top: partPort([0, halfHeight, 0], "support"),
      tailRotorMount: partPort(
        [scaled(0.08, width), scaled(0.2, height), negHalfLength],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
      leftWing: partPort(
        [scaled(0.35, width), 0, 0],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
      rightWing: partPort(
        [scaled(-0.35, width), 0, 0],
        "support",
        PART_FRAMES.Y_TO_NEG_X,
      ),
      leftDoorMount: partPort([scaled(0.125, width), 0, scaled(0.15, length)], "support"),
      rightDoorMount: partPort(
        [scaled(-0.125, width), 0, scaled(0.15, length)],
        "support",
        PART_FRAMES.Y_TO_NEG_Y,
      ),
      noseGearMount: partPort([0, negHalfHeight, scaled(0.35, length)], "support"),
      leftGearMount: partPort(
        [scaled(0.15, width), negHalfHeight, scaled(-0.05, length)],
        "support",
      ),
      rightGearMount: partPort(
        [scaled(-0.15, width), negHalfHeight, scaled(-0.05, length)],
        "support",
      ),
      controlMount: partPort([0, 0, scaled(0.25, length)], "support"),
      walkwayMount: partPort(
        [scaled(0.125, width), negHalfHeight, scaled(0.15, length)],
        "support",
      ),
    },
    sites: {
      leftSeat: {
        frame: partFrame([scaled(0.05, width), scaled(-0.2, height), scaled(0.15, length)]),
        surface: { type: "rectangle", width: 0.48, depth: 0.46 },
        material: "fabric",
      },
      rightSeat: {
        frame: partFrame([scaled(-0.05, width), scaled(-0.2, height), scaled(0.15, length)]),
        surface: { type: "rectangle", width: 0.48, depth: 0.46 },
        material: "fabric",
      },
      controlConsole: {
        frame: partFrame([0, 0, scaled(0.3, length)], PART_FRAMES.Y_TO_NEG_Z),
        surface: { type: "rectangle", width: 0.9, depth: 0.35 },
        material,
      },
      cabinTop: {
        frame: partFrame([0, negHalfHeight, 0]),
        surface: {
          type: "rectangle",
          width: scaled(0.22, width),
          depth: scaled(0.6, length),
        },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const doorLeaf = (side: "left" | "right"): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: 0.04, height: scaled(0.55, height), depth: 0.9 },
        material,
        weight: { type: "measured", kg: 14 },
      },
      ports: {
        hinge: partPort(
          [0, 0, 0.45],
          "base",
          side === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
        ),
      },
      sites: {
        grip: {
          frame: partFrame([side === "left" ? 0.03 : -0.03, 0, -0.35], PART_FRAMES.Y_TO_POS_X),
          surface: { type: "rectangle", width: 0.14, depth: 0.04 },
          material,
        },
        mouth: {
          frame: partFrame([0, 0, 0]),
          surface: { type: "rectangle", width: 0.9, depth: scaled(0.55, height) },
        },
      },
    });

  const blade = (span: Measure, chord: Measure, kg: number): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: span, height: 0.03, depth: chord },
        material: "carbon",
        weight: { type: "measured", kg },
      },
      ports: { hub: partPort([0, 0, 0], "base") },
    });

  const leverLeaf = (len: Measure, kg: number): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: 0.03, height: len, depth: 0.03 },
        material: "steel",
        weight: { type: "measured", kg },
      },
      ports: { pivot: partPort([0, scaled(-0.5, len), 0], "base") },
      sites: {
        grip: {
          frame: partFrame([0, scaled(0.5, len), 0]),
          surface: { type: "round", radius: 0.025 },
          material: "rubber",
        },
      },
    });

  const uses: Record<string, IAutoMoviePartUse> = { hull: A.use(hull) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    cabinTop: A.ref("hull", "cabinTop"),
    controlConsole: A.ref("hull", "controlConsole"),
  };
  const bands: Record<string, IAutoMoviePartRef> = {};

  if (params.kind === "aircraft") {
    uses["propeller"] = A.use(blade(1.9, 0.18, 12));
    uses["elevator"] = A.use(blade(2.6, 0.45, 9));
    uses["rudder"] = A.use(blade(0.45, 1.3, 8));
    uses["leftAileron"] = A.use(blade(1.4, 0.35, 5));
    uses["rightAileron"] = A.use(blade(1.4, 0.35, 5));
    uses["leftDoor"] = A.use(doorLeaf("left"));
    uses["rightDoor"] = A.use(doorLeaf("right"));
    uses["throttle"] = A.use(leverLeaf(0.18, 0.4));
    uses["noseGear"] =
      params.noseGear !== undefined
        ? asPartUse(params.noseGear)
        : A.use(
            declareWheelModulePart({
              band: { radius: 0.2, interval: [0.02, 0.12], material: "rubber" },
            }),
          );
    uses["leftGear"] =
      params.leftGear !== undefined
        ? asPartUse(params.leftGear)
        : A.use(
            declareWheelModulePart({
              band: { radius: 0.24, interval: [0.02, 0.14], material: "rubber" },
            }),
          );
    uses["rightGear"] =
      params.rightGear !== undefined
        ? asPartUse(params.rightGear)
        : A.use(
            declareWheelModulePart({
              band: { radius: 0.24, interval: [0.02, 0.14], material: "rubber" },
            }),
          );

    joins["propeller"] = A.hinge(A.ref("hull", "nose"), A.ref("propeller", "hub"), "endless");
    joins["elevator"] = A.hinge(A.ref("hull", "tail"), A.ref("elevator", "hub"), [-25, 25]);
    joins["rudder"] = A.hinge(A.ref("hull", "tail"), A.ref("rudder", "hub"), [-28, 28]);
    joins["leftAileron"] = A.hinge(A.ref("hull", "leftWing"), A.ref("leftAileron", "hub"), [-20, 20]);
    joins["rightAileron"] = A.hinge(A.ref("hull", "rightWing"), A.ref("rightAileron", "hub"), [-20, 20]);
    joins["leftDoor"] = A.hinge(A.ref("hull", "leftDoorMount"), A.ref("leftDoor", "hinge"), [0, 85]);
    joins["rightDoor"] = A.hinge(A.ref("hull", "rightDoorMount"), A.ref("rightDoor", "hinge"), [0, 85]);
    joins["throttle"] = A.slide(A.ref("hull", "controlMount"), A.ref("throttle", "pivot"), [0, 0.12]);
    joins["noseSteer"] = A.hinge(A.ref("hull", "noseGearMount"), A.ref("noseGear", "base"), [-35, 35]);
    joins["leftGearJoin"] = A.fixed(A.ref("hull", "leftGearMount"), A.ref("leftGear", "base"));
    joins["rightGearJoin"] = A.fixed(A.ref("hull", "rightGearMount"), A.ref("rightGear", "base"));

    controls["propeller"] = { joint: "propeller" };
    controls["elevator"] = { joint: "elevator" };
    controls["rudder"] = { joint: "rudder" };
    controls["leftAileron"] = { joint: "leftAileron" };
    controls["rightAileron"] = { joint: "rightAileron" };
    controls["leftDoor"] = { joint: "leftDoor" };
    controls["rightDoor"] = { joint: "rightDoor" };
    controls["throttle"] = { joint: "throttle" };
    controls["noseSteer"] = { joint: "noseSteer" };
    controls["noseWheel"] = A.ref("noseGear", "spin");
    controls["leftWheel"] = A.ref("leftGear", "spin");
    controls["rightWheel"] = A.ref("rightGear", "spin");

    sites["leftSeat"] = A.ref("hull", "leftSeat");
    sites["rightSeat"] = A.ref("hull", "rightSeat");
    sites["leftDoorGrip"] = A.ref("leftDoor", "grip");
    sites["rightDoorGrip"] = A.ref("rightDoor", "grip");
    sites["throttleKnob"] = A.ref("throttle", "grip");

    bands["noseRoad"] = A.ref("noseGear", "road");
    bands["leftRoad"] = A.ref("leftGear", "road");
    bands["rightRoad"] = A.ref("rightGear", "road");
  } else if (params.kind === "helicopter") {
    uses["mainRotor"] = A.use(blade(9.5, 0.28, 65));
    uses["tailRotor"] = A.use(blade(1.6, 0.14, 10));
    uses["leftFrontDoor"] = A.use(doorLeaf("left"));
    uses["rightFrontDoor"] = A.use(doorLeaf("right"));
    uses["cyclic"] = A.use(leverLeaf(0.45, 1.2));
    uses["leftCollective"] = A.use(leverLeaf(0.38, 1.0));

    joins["mainRotor"] = A.hinge(A.ref("hull", "top"), A.ref("mainRotor", "hub"), "endless");
    joins["tailRotor"] = A.hinge(A.ref("hull", "tailRotorMount"), A.ref("tailRotor", "hub"), "endless");
    joins["leftFrontDoor"] = A.hinge(A.ref("hull", "leftDoorMount"), A.ref("leftFrontDoor", "hinge"), [0, 85]);
    joins["rightFrontDoor"] = A.hinge(A.ref("hull", "rightDoorMount"), A.ref("rightFrontDoor", "hinge"), [0, 85]);
    joins["cyclicPitch"] = A.hinge(A.ref("hull", "controlMount"), A.ref("cyclic", "pivot"), [-18, 18]);
    joins["leftCollective"] = A.hinge(A.ref("hull", "controlMount"), A.ref("leftCollective", "pivot"), [0, 32]);

    controls["mainRotor"] = { joint: "mainRotor" };
    controls["tailRotor"] = { joint: "tailRotor" };
    controls["leftFrontDoor"] = { joint: "leftFrontDoor" };
    controls["rightFrontDoor"] = { joint: "rightFrontDoor" };
    controls["cyclicPitch"] = { joint: "cyclicPitch" };
    controls["leftCollective"] = { joint: "leftCollective" };

    sites["leftFrontSeat"] = A.ref("hull", "leftSeat");
    sites["rightFrontSeat"] = A.ref("hull", "rightSeat");
    sites["leftFrontDoorGrip"] = A.ref("leftFrontDoor", "grip");
    sites["rightFrontDoorGrip"] = A.ref("rightFrontDoor", "grip");
    sites["leftCyclicGrip"] = A.ref("cyclic", "grip");
    sites["leftCollectiveGrip"] = A.ref("leftCollective", "grip");
  } else {
    uses["boardingHatch"] = A.use(doorLeaf("left"));
    uses["attitudeStick"] = A.use(leverLeaf(0.28, 0.8));
    uses["thrustLever"] = A.use(leverLeaf(0.22, 0.6));

    joins["boardingHatch"] = A.hinge(A.ref("hull", "leftDoorMount"), A.ref("boardingHatch", "hinge"), [0, 105]);
    joins["attitudePitch"] = A.hinge(A.ref("hull", "controlMount"), A.ref("attitudeStick", "pivot"), [-25, 25]);
    joins["thrust"] = A.slide(A.ref("hull", "controlMount"), A.ref("thrustLever", "pivot"), [0, 0.14]);

    controls["boardingHatch"] = { joint: "boardingHatch" };
    controls["attitudePitch"] = { joint: "attitudePitch" };
    controls["thrust"] = { joint: "thrust" };

    sites["crewSeat"] = A.ref("hull", "leftSeat");
    sites["boardingGrip"] = A.ref("boardingHatch", "grip");
    sites["boardingMouth"] = A.ref("boardingHatch", "mouth");
    sites["attitudeGrip"] = A.ref("attitudeStick", "grip");
    sites["thrustGrip"] = A.ref("thrustLever", "grip");

    if (params.walkway) {
      const walkwayLeaf: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: { type: "box", width: 2.2, height: 0.08, depth: 1.1 },
          material: "steel",
          weight: { type: "measured", kg: 45 },
        },
        ports: { base: partPort([-1.1, 0, 0], "base") },
        sites: {
          boardingWalkway: {
            frame: partFrame([0, 0.04, 0]),
            surface: { type: "rectangle", width: 2.2, depth: 1.1 },
            material: "steel",
          },
        },
      });
      uses["walkway"] = A.use(walkwayLeaf);
      joins["walkwayJoin"] = A.fixed(A.ref("hull", "walkwayMount"), A.ref("walkway", "base"));
      sites["boardingWalkway"] = A.ref("walkway", "boardingWalkway");
    }
    if (params.engines) {
      const nozzleLeaf: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: 0.35, inner: 0.18 },
              { y: 0.6, outer: 0.55, inner: 0.45 },
            ],
          },
          material: "titanium",
          weight: { type: "measured", kg: 90 },
        },
        ports: { base: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z) },
      });
      uses["engineNozzle"] = A.use(nozzleLeaf);
      joins["engineJoin"] = A.fixed(A.ref("hull", "tail"), A.ref("engineNozzle", "base"));
    }
  }

  return A.assemble({
    base: "hull",
    uses,
    joins,
    ports: {
      base: A.ref("hull", "base"),
      leftWing: A.ref("hull", "leftWing"),
      rightWing: A.ref("hull", "rightWing"),
    },
    controls,
    sites,
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
