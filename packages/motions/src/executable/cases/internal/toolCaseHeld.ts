import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidCaptureProp } from "./rigidCaptureProp";
import { toolCaseContact } from "./toolCaseContact";

/*
 * The tool's lay, a quarter turn about x that brings its handle level.
 */
const LAID: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(90);

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

export interface IToolCaseSpec {
  readonly modelId: string;
  readonly gripSymmetry: NonNullable<IAutoMovieAffordance["symmetry"]>;
  readonly face: {
    readonly kind: "surface" | "ledge";
    readonly at: IAutoMovieVector3;
    readonly out: IAutoMovieVector3;
    readonly along: IAutoMovieVector3;
    readonly direction: NonNullable<IAutoMovieAffordance["direction"]>;
    readonly symmetry?: IAutoMovieAffordance["symmetry"];
  };
}

export const HAMMER_CASE_SPEC: IToolCaseSpec = {
  modelId: "tool-hammer",
  gripSymmetry: "half",
  face: { kind: "surface", at: { x: 0, y: 0.285, z: 0.055 }, out: Z, along: X, direction: "normal" },
};

export const SAW_CASE_SPEC: IToolCaseSpec = {
  modelId: "tool-saw",
  gripSymmetry: "none",
  face: { kind: "ledge", at: { x: 0, y: 0.2, z: 0.05 }, out: Z, along: Y, direction: "normal" },
};

export const SPOON_CASE_SPEC: IToolCaseSpec = {
  modelId: "tool-stir",
  gripSymmetry: "half",
  face: { kind: "surface", at: { x: 0, y: 0.27, z: 0.001 }, out: Z, along: X, direction: "normal" },
};

export const SCREWDRIVER_CASE_SPEC: IToolCaseSpec = {
  modelId: "tool-screwdriver",
  gripSymmetry: "round",
  face: {
    kind: "surface",
    at: { x: 0, y: 0.3, z: 0 },
    out: Y,
    along: X,
    direction: "along",
    symmetry: "round",
  },
};

const DEFAULT_BODY: IAutoMovieBody = { mass: 0.5, centerOfMass: null, restitution: 0.2 };
const DEFAULT_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/internal/toolCaseHeld.ts",
  line: 67,
  column: 3,
};

/*
 * A one-hand tool shaped as `createTool` shapes it, lying level on a bench with
 * its working end ahead: a 0.3 m handle along its `+Y`, its `grip` taken from
 * `-Z` near the butt and its `face` declared explicitly by `spec`.
 */
export function toolCaseHeld(
  spec: IToolCaseSpec,
  at: IAutoMovieVector3,
  body: IAutoMovieBody = DEFAULT_BODY,
  location: IAutoMovieCompilerLocation = DEFAULT_LOCATION,
): IAutoMovieMotionPerformance.IProp {
  const face: IAutoMovieAffordance = toolCaseContact(
    "face",
    spec.face.kind,
    spec.face.at,
    spec.face.out,
    spec.face.along,
    {
      direction: spec.face.direction,
      ...(spec.face.symmetry === undefined ? {} : { symmetry: spec.face.symmetry }),
    },
  );
  return rigidCaptureProp(
    {
      id: "tool",
      location,
      frame: { position: at, rotation: LAID },
      points: {},
    },
    spec.modelId,
    body,
    [
      {
        id: "handle",
        material: "wood",
        transform: {
          position: { x: 0, y: 0.15, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        kind: "capsule",
        radius: 0.015,
        halfLength: 0.135,
      },
    ],
    [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0.06, z: 0 },
        { x: 0, y: 0, z: -1 },
        Y,
        {
          grip: "power",
          symmetry: spec.gripSymmetry,
          aperture: 0.03,
          length: 0.1,
        },
      ),
      face,
    ],
  );
}
