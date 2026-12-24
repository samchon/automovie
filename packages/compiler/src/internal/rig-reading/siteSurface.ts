import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieRigSurface, IAutoMovieRigSurfacePatch } from "@automovie/interface";

/**
 * The surface at which a contact of a model touches, in the frame of its site.
 *
 * A stated surface is taken as it is. Without one it follows from the sizes. Which of them
 * count depends on the kind of the contact, as the declaration of each size says. A
 * contact without its sizes is a point.
 *
 * A circle of `n` corners misses the round one by `1 − cos(π / n)` of its radius:
 * 0.9 % for the 24 points of a rim and 1.9 % for the 16 corners of a round face.
 */
export function siteSurface(contact: IAutoMovieAffordance): IAutoMovieRigSurface {
  const { kind, extent, outline, radius, length, width, depth, height, aperture } = contact;
  if (contact.surface !== undefined) return contact.surface;
  if (extent !== null) return patch(AutoMovieGeometryMath.prepareConvexHull2D()(extent));
  switch (kind) {
    case "handle":
    case "bar":
    case "rein":
    case "ledge":
      return length === undefined ? { type: "point" } : {
        type: "line",
        points: [{ x: 0 - length / 2, y: 0, z: 0 }, { x: length / 2, y: 0, z: 0 }],
        closed: false,
        radius: (kind === "bar" ? radius : undefined) ?? (aperture ?? 0) / 2,
      };
    case "surface":
    case "pedal":
    case "stirrup":
    case "cavity":
      if (outline !== undefined) return patch(outline);
      return width === undefined || depth === undefined
        ? { type: "point" }
        : rectangle(width, 0 - depth / 2, depth / 2);
    case "seat":
      return width === undefined || depth === undefined ? { type: "point" } : rectangle(width, 0 - depth, 0);
    case "aperture":
      return width === undefined || height === undefined
        ? { type: "point" }
        : rectangle(width, 0 - height / 2, height / 2);
    case "wheel":
      return radius === undefined ? { type: "point" } : {
        type: "line",
        points: circle(radius, 24).map((point) => ({ x: point.x, y: 0, z: point.z })),
        closed: true,
        radius: (aperture ?? 0) / 2,
      };
    case "socket":
    case "circular-aperture":
    case "knob":
    case "button":
    case "trigger":
    case "hook":
      return radius === undefined ? { type: "point" } : patch(circle(radius, 16));
    case "crank":
    case "hinge":
    case "slider":
    case "stack-top":
      return { type: "point" };
  }
}

function patch(outline: readonly IAutoMovieRigSurfacePatch.ICorner[]): IAutoMovieRigSurface {
  return { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) };
}

function rectangle(width: number, back: number, front: number): IAutoMovieRigSurface {
  const half: number = width / 2;
  return patch([{ x: 0 - half, z: back }, { x: half, z: back }, { x: half, z: front }, { x: 0 - half, z: front }]);
}

function circle(radius: number, corners: number): readonly IAutoMovieRigSurfacePatch.ICorner[] {
  return Array.from({ length: corners }, (_, index: number): IAutoMovieRigSurfacePatch.ICorner => {
    const angle: number = (2 * Math.PI * index) / corners;
    return { x: radius * Math.cos(angle), z: radius * Math.sin(angle) };
  });
}
