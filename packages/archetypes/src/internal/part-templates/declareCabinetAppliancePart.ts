import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare cabinets, drawer units and hinged appliances (refrigerator, microwave, range,
 * washing machine, overhead bin, vending machine, safe, hinged cabinet, showcase, storage)
 * with independent door/drawer ownership and carried handle grips.
 */
export function declareCabinetAppliancePart(params: {
  readonly kind:
    | "refrigerator"
    | "microwave"
    | "range"
    | "washingMachine"
    | "overheadBin"
    | "vendingMachine"
    | "safe"
    | "hingedCabinet"
    | "drawerUnit"
    | "showcase"
    | "storage";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly hingeSide?: "left" | "right";
  readonly drawers?: number;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const width: Measure =
    params.width ??
    (params.kind === "microwave"
      ? 0.52
      : params.kind === "safe"
        ? 0.48
        : params.kind === "refrigerator"
          ? 0.72
          : 0.8);
  const height: Measure =
    params.height ??
    (params.kind === "microwave"
      ? 0.32
      : params.kind === "safe"
        ? 0.55
        : params.kind === "refrigerator"
          ? 1.85
          : params.kind === "vendingMachine"
            ? 1.83
            : 0.9);
  const depth: Measure =
    params.depth ??
    (params.kind === "microwave"
      ? 0.42
      : params.kind === "refrigerator"
        ? 0.7
        : 0.6);
  const material: string =
    params.material ??
    (params.kind === "hingedCabinet" || params.kind === "drawerUnit"
      ? "wood"
      : "steel");

  const halfWidth: Measure = scaled(0.5, width);
  const negHalfWidth: Measure = scaled(-0.5, width);
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);
  const halfDepth: Measure = scaled(0.5, depth);
  const hingeSide: "left" | "right" = params.hingeSide ?? "left";
  const hingeX: Measure = hingeSide === "left" ? halfWidth : negHalfWidth;
  const hingeQuat =
    hingeSide === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;

  const drawerCount: number =
    params.kind === "drawerUnit" ? Math.max(1, params.drawers ?? 3) : 0;
  const carcassPorts: Record<string, IAutoMoviePartPort> = {
    base: partPort([0, negHalfHeight, 0], "base"),
    doorHinge: partPort([hingeX, 0, halfDepth], "support", hingeQuat),
    fridgeHinge: partPort([halfWidth, scaled(0.18, height), halfDepth], "support"),
    freezerHinge: partPort([halfWidth, scaled(-0.32, height), halfDepth], "support"),
    bottomHinge: partPort([0, negHalfHeight, halfDepth], "support", PART_FRAMES.Y_TO_POS_X),
    topHinge: partPort([0, halfHeight, halfDepth], "support", PART_FRAMES.Y_TO_POS_X),
    drumAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    dialMount: partPort([scaled(0.28, width), scaled(0.32, height), halfDepth], "support", PART_FRAMES.Y_TO_POS_Z),
  };
  for (let i = 0; i < drawerCount; i += 1) {
    const share: number = (i + 0.5) / drawerCount - 0.5;
    carcassPorts[`drawerRail${i + 1}`] = partPort(
      [0, scaled(share, height), halfDepth],
      "support",
      PART_FRAMES.Y_TO_POS_Z,
    );
  }

  const carcass: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: params.kind === "refrigerator" ? 72 : 34 },
    },
    ports: carcassPorts,
    sites: {
      rest: {
        frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth },
        material,
      },
      top: {
        frame: partFrame([0, halfHeight, 0]),
        surface: { type: "rectangle", width, depth },
        material,
      },
      inside: {
        frame: partFrame([0, 0, 0]),
        surface: { type: "rectangle", width: scaled(0.85, width), depth: scaled(0.85, depth) },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const makeDoor = (
    doorHeight: Measure,
    side: "left" | "right",
    kg: number,
  ): IAutoMoviePartLeaf => {
    const doorHalfW: Measure = scaled(0.5, width);
    const doorHingeX: Measure = side === "left" ? doorHalfW : scaled(-1, doorHalfW);
    const gripX: Measure = side === "left" ? scaled(-0.4, width) : scaled(0.4, width);
    return A.leaf({
      element: {
        shape: { type: "box", width, height: doorHeight, depth: 0.045 },
        material,
        weight: { type: "measured", kg },
      },
      ports: {
        hinge: partPort(
          [doorHingeX, 0, -0.0225],
          "base",
          side === "left" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
        ),
        handleMount: partPort([gripX, 0, 0.0225], "support", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        grip: {
          frame: partFrame([gripX, 0, 0.045], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius: 0.015, thickness: 0.22 },
          material: "steel",
        },
      },
    });
  };

  const uses: Record<string, IAutoMoviePartUse> = { carcass: A.use(carcass) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("carcass", "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("carcass", "rest"),
    top: A.ref("carcass", "top"),
    inside: A.ref("carcass", "inside"),
  };

  if (params.kind === "refrigerator") {
    uses["fridgeDoor"] = A.use(makeDoor(scaled(0.62, height), "left", 9));
    uses["freezerDoor"] = A.use(makeDoor(scaled(0.34, height), "left", 6));
    joins["fridgeDoor"] = A.hinge(A.ref("carcass", "fridgeHinge"), A.ref("fridgeDoor", "hinge"), [0, 110]);
    joins["freezerDoor"] = A.hinge(A.ref("carcass", "freezerHinge"), A.ref("freezerDoor", "hinge"), [0, 110]);
    controls["fridgeDoor"] = { joint: "fridgeDoor" };
    controls["freezerDoor"] = { joint: "freezerDoor" };
    ports["fridgeGripPort"] = A.ref("fridgeDoor", "handleMount");
    ports["freezerGripPort"] = A.ref("freezerDoor", "handleMount");
    sites["fridgeGrip"] = A.ref("fridgeDoor", "grip");
    sites["freezerGrip"] = A.ref("freezerDoor", "grip");
  } else if (params.kind === "drawerUnit") {
    const drawerHeight: Measure = scaled(0.88 / drawerCount, height);
    const travel: Measure = scaled(0.7, depth);
    for (let i = 1; i <= drawerCount; i += 1) {
      const id: string = `drawer${i}`;
      const drawerLeaf: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: {
            type: "box",
            width: difference(width, 0.04),
            height: drawerHeight,
            depth: scaled(0.85, depth),
          },
          material,
          weight: { type: "measured", kg: 4 },
        },
        ports: {
          rail: partPort([0, 0, scaled(0.425, depth)], "base", PART_FRAMES.Y_TO_POS_Z),
          pullPort: partPort([0, 0, sum(scaled(0.425, depth), 0.02)], "support", PART_FRAMES.Y_TO_POS_Z),
        },
        sites: {
          grip: {
            frame: partFrame([0, 0, sum(scaled(0.425, depth), 0.02)], PART_FRAMES.Y_TO_POS_Z),
            surface: { type: "rectangle", width: 0.14, depth: 0.03 },
            material: "steel",
          },
          inside: {
            frame: partFrame([0, 0, 0]),
            surface: { type: "rectangle", width: difference(width, 0.08), depth: scaled(0.8, depth) },
            material,
          },
        },
      });
      uses[id] = A.use(drawerLeaf);
      joins[id] = A.slide(A.ref("carcass", `drawerRail${i}`), A.ref(id, "rail"), [0, travel]);
      controls[id] = { joint: id };
      ports[`${id}Pull`] = A.ref(id, "pullPort");
      sites[`${id}Grip`] = A.ref(id, "grip");
    }
  } else if (params.kind === "range") {
    const ovenDoor: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: scaled(0.75, height), depth: 0.05 },
        material,
        weight: { type: "measured", kg: 11 },
      },
      ports: {
        hinge: partPort([0, scaled(-0.375, height), 0], "base", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        grip: {
          frame: partFrame([0, scaled(0.32, height), 0.05], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius: 0.015, thickness: scaled(0.7, width) },
          material: "steel",
        },
      },
    });
    uses["ovenDoor"] = A.use(ovenDoor);
    joins["ovenDoor"] = A.hinge(A.ref("carcass", "bottomHinge"), A.ref("ovenDoor", "hinge"), [0, 90]);
    controls["ovenDoor"] = { joint: "ovenDoor" };
    sites["ovenGrip"] = A.ref("ovenDoor", "grip");
  } else if (params.kind === "overheadBin" || params.kind === "vendingMachine") {
    const flapName: string = params.kind === "overheadBin" ? "doorHinge" : "flap";
    const flapLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: scaled(0.85, width), height: 0.28, depth: 0.03 },
        material,
        weight: { type: "measured", kg: 3.2 },
      },
      ports: { hinge: partPort([0, 0.14, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      sites: {
        grip: {
          frame: partFrame([0, -0.1, 0.02], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "rectangle", width: 0.2, depth: 0.04 },
          material,
        },
      },
    });
    uses[flapName] = A.use(flapLeaf);
    joins[flapName] = A.hinge(A.ref("carcass", "topHinge"), A.ref(flapName, "hinge"), [0, 85]);
    controls[flapName] = { joint: flapName };
    sites["grip"] = A.ref(flapName, "grip");
    if (params.kind === "overheadBin") {
      controls["latch"] = { channel: "latch" };
      return A.assemble({
        base: "carcass",
        uses,
        joins,
        ports,
        controls,
        sites,
        rig: {
          channels: [{ id: "latch", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
          couplings: [
            {
              type: "latch",
              id: "binLatch",
              locked: { of: "doorHinge" },
              by: { of: "latch" },
              free: { least: 0.5, most: 1 },
            },
          ],
        },
        ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
      });
    }
  } else if (
    params.kind === "microwave" ||
    params.kind === "washingMachine" ||
    params.kind === "safe" ||
    params.kind === "hingedCabinet"
  ) {
    uses["door"] = A.use(makeDoor(height, hingeSide, 5.5));
    joins["door"] = A.hinge(A.ref("carcass", "doorHinge"), A.ref("door", "hinge"), [0, 110]);
    controls["door"] = { joint: "door" };
    ports["doorGripPort"] = A.ref("door", "handleMount");
    sites["grip"] = A.ref("door", "grip");

    if (params.kind === "washingMachine") {
      const drum: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: 0.24, inner: 0.22 },
              { y: 0.38, outer: 0.24, inner: 0.22 },
            ],
          },
          material: "steel",
          weight: { type: "measured", kg: 8 },
        },
        ports: { axis: partPort([0, 0.19, 0], "base") },
      });
      const dial: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: 0.025, inner: 0 },
              { y: 0.02, outer: 0.025, inner: 0 },
            ],
          },
          material: "plastic",
          weight: { type: "measured", kg: 0.08 },
        },
        ports: { pivot: partPort([0, 0, 0], "base") },
      });
      uses["drum"] = A.use(drum);
      uses["dial"] = A.use(dial);
      joins["drum"] = A.hinge(A.ref("carcass", "drumAxis"), A.ref("drum", "axis"), "endless");
      joins["dial"] = A.hinge(A.ref("carcass", "dialMount"), A.ref("dial", "pivot"), "endless");
      controls["drum"] = { joint: "drum" };
      controls["dial"] = { joint: "dial" };
    }

    if (params.kind === "safe") {
      const dial: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: 0.04, inner: 0 },
              { y: 0.03, outer: 0.04, inner: 0 },
            ],
          },
          material: "steel",
          weight: { type: "measured", kg: 0.3 },
        },
        ports: { pivot: partPort([0, 0, 0], "base") },
      });
      const handle: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: { type: "box", width: 0.14, height: 0.025, depth: 0.025 },
          material: "steel",
          weight: { type: "measured", kg: 0.5 },
        },
        ports: { pivot: partPort([0, 0, -0.0125], "base") },
      });
      uses["dial"] = A.use(dial);
      uses["handle"] = A.use(handle);
      joins["dial"] = A.hinge(A.ref("door", "handleMount"), A.ref("dial", "pivot"), "endless");
      joins["handle"] = A.hinge(A.ref("door", "handleMount"), A.ref("handle", "pivot"), [0, 90]);
      controls["dial"] = { joint: "dial" };
      controls["handle"] = { joint: "handle" };
    }
  }

  return A.assemble({
    base: "carcass",
    uses,
    joins,
    ports,
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
