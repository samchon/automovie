import type {
  IAutoMovieExportError,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import { levelGltfTransform } from "../gltf/levelGltfTransform";
import { countNumbers } from "./countNumbers";

/**
 * Choose the rig of an edit and count the bytes of its copy.
 *
 * The edited rig is taken as a whole. Where it lacks a link of the template, or a place in it is
 * no finite frame, the rig of the template stays as a whole, since places of two bodies fit no
 * skin.
 */
export function inspectShapeRig(
  template: IAutoMovieSkinRig | undefined,
  edited: IAutoMovieSkinRig | undefined,
  errors: IAutoMovieExportError[],
): { rig: IAutoMovieSkinRig | undefined; bytes: number } {
  if (!edited) return { rig: template, bytes: 0 };
  const before: number = errors.length;
  if (!template)
    invalid(edited.rig.id, "The template has no rig. The edit goes on without one.");
  const links: ReadonlySet<string> = new Set(
    edited.rig.links.map(({ id }) => id),
  );
  for (const { id } of template?.rig.links ?? [])
    if (!links.has(id))
      invalid(id, "The edited rig lacks this link. The rig of the template stays.");
  if (unusable(edited.root))
    invalid(edited.rig.id, "The root has no finite frame. The rig of the template stays.");
  for (const { child, frame } of edited.rig.joints ?? [])
    if (unusable(frame))
      invalid(child, "The link has no finite frame at rest. The rig of the template stays.");
  return errors.length > before
    ? { rig: template, bytes: 0 }
    : { rig: edited, bytes: 8 * countNumbers(edited) };

  /** Whether a place has no direction or leaves the range of binary32. */
  function unusable(
    { position: p, rotation: q }: IAutoMovieRigidTransform,
  ): boolean {
    return levelGltfTransform({ translation: p, rotation: q, scale: { x: 1, y: 1, z: 1 } }) === null ||
      [p.x, p.y, p.z, q.x, q.y, q.z, q.w].some((value) => Math.abs(Math.fround(value)) === Infinity);
  }

  function invalid(link: string, reason: string): void {
    errors.push(
      exportError(
        "binding",
        "frame.rig",
        link,
        "The links of the template, each with a finite frame at rest",
        reason,
        "Synchronize the master rig before capture.",
      ),
    );
  }
}
