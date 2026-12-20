import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The same local sphere supplies collision geometry and the capture. */
export const THROW_CASE_SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "ball", kind: "sphere", material: "rubber", transform: origin, radius: 0.085,
};
