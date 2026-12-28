import type { IAutoMovieFilmView } from "@automovie/interface";

// Each read of a staging has its own buffers. Its compiled motion, the environment with its
// draws and lights, and the declarations of the shot are read and never written, so a view
// lends them. Only the camera tables, which a play keeps between its reads, are copied.
export function publishView(
  view: IAutoMovieFilmView,
  shotSecond: number = view.shotSecond,
): IAutoMovieFilmView {
  const { camera, projection, focusPoint, lens, settings } = view;
  return {
    ...view,
    camera: camera && {
      position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      rotation: {
        x: camera.rotation.x,
        y: camera.rotation.y,
        z: camera.rotation.z,
        w: camera.rotation.w,
      },
    },
    projection: projection && { ...projection },
    focusPoint:
      focusPoint === null || focusPoint === undefined
        ? focusPoint
        : { x: focusPoint.x, y: focusPoint.y, z: focusPoint.z },
    lens: lens && { ...lens },
    settings: settings && { ...settings },
    shotSecond,
  };
}
