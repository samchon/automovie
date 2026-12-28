import type {
  IAutoMovieModelDeclaration,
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
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare interior control mechanisms (access hardware, dial/lever control, tilting mirror,
 * turnstile barrier and window coverings).
 */
export function declareInteriorMechanismPart(params: {
  readonly kind:
    | "accessKeypad"
    | "doorbell"
    | "key"
    | "keycard"
    | "dial"
    | "lever"
    | "mirror"
    | "turnstile"
    | "blinds"
    | "curtain"
    | "curtainPanel";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly farCabinet?: boolean;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const width: Measure =
    params.width ??
    (params.kind === "blinds" || params.kind === "curtain" || params.kind === "curtainPanel"
      ? 1.2
      : params.kind === "mirror"
        ? 0.6
        : params.kind === "turnstile"
          ? 0.28
          : 0.12);
  const height: Measure =
    params.height ??
    (params.kind === "blinds" || params.kind === "curtain" || params.kind === "curtainPanel"
      ? 1.5
      : params.kind === "mirror" || params.kind === "turnstile"
        ? 1.0
        : 0.14);
  const depth: Measure =
    params.depth ?? (params.kind === "turnstile" ? 0.95 : 0.04);
  const material: string =
    params.material ??
    (params.kind === "curtain" || params.kind === "curtainPanel"
      ? "fabric"
      : params.kind === "mirror"
        ? "glass"
        : "steel");
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);
  const halfDepth: Measure = scaled(0.5, depth);

  const housing: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: params.kind === "turnstile" ? 42 : 0.8 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      frontAxis: partPort([0, 0, halfDepth], "support", PART_FRAMES.Y_TO_POS_Z),
      tiltAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
      armPivot: partPort([scaled(0.5, width), scaled(0.25, height), 0], "support", PART_FRAMES.Y_TO_POS_Z),
      railAxis: partPort([0, halfHeight, 0], "support"),
      slideAxis: partPort([0, halfHeight, 0], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
    },
    sites: {
      rest: {
        frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth },
        material,
      },
      grip: {
        frame: partFrame([0, 0, halfDepth], PART_FRAMES.Y_TO_POS_Z),
        surface: { type: "rectangle", width, depth: height },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = { housing: A.use(housing) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("housing", "rest"),
    grip: A.ref("housing", "grip"),
  };

  if (params.kind === "accessKeypad" || params.kind === "doorbell") {
    const btn: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.03, height: 0.03, depth: 0.015 },
        material: "plastic",
        weight: { type: "measured", kg: 0.02 },
      },
      ports: { stem: partPort([0, 0, -0.0075], "base", PART_FRAMES.Y_TO_POS_Z) },
      sites: {
        push: {
          frame: partFrame([0, 0, 0.0075], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "rectangle", width: 0.03, depth: 0.03 },
          material: "plastic",
        },
      },
    });
    uses["button"] = A.use(btn);
    joins["button"] = A.slide(A.ref("housing", "frontAxis"), A.ref("button", "stem"), [-0.005, 0]);
    controls["button"] = { joint: "button" };
    sites["push"] = A.ref("button", "push");
  } else if (params.kind === "dial" || params.kind === "lever") {
    const actuator: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape:
          params.kind === "dial"
            ? {
                type: "tube",
                stations: [
                  { y: 0, outer: 0.03, inner: 0 },
                  { y: 0.025, outer: 0.03, inner: 0 },
                ],
              }
            : { type: "box", width: 0.02, height: 0.12, depth: 0.02 },
        material: "steel",
        weight: { type: "measured", kg: 0.15 },
      },
      ports: {
        pivot: partPort(
          [0, params.kind === "dial" ? 0 : -0.06, 0],
          "base",
          params.kind === "dial" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_POS_X,
        ),
      },
      sites: {
        grip: {
          frame: partFrame([0, params.kind === "dial" ? 0.025 : 0.06, 0]),
          surface: { type: "round", radius: 0.02 },
          material: "steel",
        },
      },
    });
    const jointId: string = params.kind === "dial" ? "dial" : "lever";
    uses[jointId] = A.use(actuator);
    joins[jointId] = A.hinge(
      A.ref("housing", params.kind === "dial" ? "frontAxis" : "tiltAxis"),
      A.ref(jointId, "pivot"),
      params.kind === "dial" ? [-150, 150] : [-45, 45],
    );
    controls[jointId] = { joint: jointId };
    sites["grip"] = A.ref(jointId, "grip");
  } else if (params.kind === "mirror") {
    const glass: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height, depth: 0.01 },
        material: "glass",
        weight: { type: "measured", kg: 4.5 },
      },
      ports: { pivot: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      sites: {
        face: {
          frame: partFrame([0, 0, 0.005], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "rectangle", width, depth: height },
          material: "glass",
        },
      },
    });
    uses["glass"] = A.use(glass);
    joins["tilt"] = A.hinge(A.ref("housing", "tiltAxis"), A.ref("glass", "pivot"), [-25, 25]);
    controls["tilt"] = { joint: "tilt" };
    sites["face"] = A.ref("glass", "face");
  } else if (params.kind === "turnstile") {
    const arm: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: 0.02, inner: 0 },
            { y: 0.55, outer: 0.02, inner: 0 },
          ],
        },
        material: "steel",
        weight: { type: "measured", kg: 2.4 },
      },
      ports: { pivot: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      sites: {
        push: {
          frame: partFrame([0, 0.35, 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius: 0.02, thickness: 0.4 },
          material: "steel",
        },
      },
    });
    uses["arm"] = A.use(arm);
    joins["barrierArm"] = A.hinge(A.ref("housing", "armPivot"), A.ref("arm", "pivot"), "endless");
    controls["barrierArm"] = { joint: "barrierArm" };
    sites["push"] = A.ref("arm", "push");
  } else if (params.kind === "blinds" || params.kind === "curtain" || params.kind === "curtainPanel") {
    const shade: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height, depth: 0.02 },
        material,
        weight: { type: "measured", kg: 2.2 },
      },
      ports: {
        carrier: partPort(
          [0, halfHeight, 0],
          "base",
          params.kind === "blinds" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_POS_X_ROLL,
        ),
        slatAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    });
    uses["shade"] = A.use(shade);
    if (params.kind === "blinds") {
      const slat: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: { type: "box", width, height: 0.025, depth: 0.004 },
          material: "aluminum",
          weight: { type: "measured", kg: 0.1 },
        },
        ports: { pivot: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X) },
      });
      uses["slat"] = A.use(slat);
      joins["lift"] = A.slide(A.ref("housing", "railAxis"), A.ref("shade", "carrier"), [0, height]);
      joins["slatTilt"] = A.hinge(A.ref("shade", "slatAxis"), A.ref("slat", "pivot"), [-75, 75]);
      controls["lift"] = { joint: "lift" };
      controls["slatTilt"] = { joint: "slatTilt" };
    } else {
      joins["cordPull"] = A.slide(A.ref("housing", "slideAxis"), A.ref("shade", "carrier"), [0, width]);
      controls["cordPull"] = { joint: "cordPull" };
    }
  }

  return A.assemble({
    base: "housing",
    uses,
    joins,
    ports: { base: A.ref("housing", "base") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
