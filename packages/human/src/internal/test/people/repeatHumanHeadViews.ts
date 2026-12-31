import type { IAutoMovieCaptureCellRecord, IAutoMovieInspectionCamera } from "@automovie/interface";
import { AutoMovieRenderInspectionCamera, type IAutoMovieRenderDrawSubject } from "@automovie/render";

/**
 * Keep a head survey on its earlier cameras as the outline changes. Only the
 * horizontal centre may move. The current pose, head heights, lens, raster and
 * direction must still agree, including when several passes share a picture.
 */
export function repeatHumanHeadViews(
  subject: IAutoMovieRenderDrawSubject,
  rows: readonly IAutoMovieCaptureCellRecord[],
): IAutoMovieRenderDrawSubject {
  const views = new Map<number, { label: string; text: string; view: IAutoMovieInspectionCamera }>();
  for (const row of rows) {
    if (!row.success || row.view !== "film" || !row.camera || !row.label)
      throw new Error(`Missing head view at ${row.time.seconds}.`);
    const earlier = views.get(row.time.seconds);
    if (earlier) {
      if (earlier.label !== row.label || earlier.text !== row.camera)
        throw new Error(`Inconsistent head views at ${row.time.seconds}.`);
      continue;
    }
    const read = AutoMovieRenderInspectionCamera.decodeRecorded(row.camera);
    if (!read.success || read.value.projection !== "perspective" || !read.value.projectionIdentity)
      throw new Error(`Invalid camera for ${row.label}.`);
    views.set(row.time.seconds, { label: row.label, text: row.camera, view: read.value });
  }
  return {
    async create() {
      const scene = await subject.create();
      const { camera } = scene;
      return {
        ...scene,
        async seek(seconds: number): Promise<void> {
          await scene.seek(seconds);
          const earlier = views.get(seconds);
          if (!earlier || earlier.label !== scene.instants?.find((t) => t.seconds === seconds)?.label)
            throw new Error(`No matching head view at ${seconds}.`);
          const { position, target, projectionIdentity } = earlier.view;
          if (!projectionIdentity || projectionIdentity.width !== scene.width || projectionIdentity.height !== scene.height ||
              projectionIdentity.layers !== camera.layers.mask || camera.position.y !== position.y ||
              !projectionIdentity.viewToClip.every((x, i) => x === camera.projectionMatrix.elements[i]) ||
              !projectionIdentity.worldToView.slice(0, 12).every((x, i) =>
                Math.abs(x - camera.matrixWorldInverse.elements[i]!) < 1e-12))
            throw new Error(`Head framing changed for ${earlier.label}.`);
          camera.position.set(position.x, position.y, position.z);
          camera.lookAt(target.x, target.y, target.z);
          camera.updateMatrixWorld(true);
          if (!projectionIdentity.worldToView.every((x, i) => x === camera.matrixWorldInverse.elements[i]))
            throw new Error(`Cannot repeat the camera for ${earlier.label}.`);
        },
      };
    },
  };
}
