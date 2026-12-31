import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { formsMesh } from "../model-form/formsMesh";
import { oneSidedArea } from "./oneSidedArea";

/** Share one element across placements. Only area readers need its separate surfaces. */
export function prepareScatterElement(forms: readonly IModelForm[]) {
  let members: readonly IAutoMovieMesh[] | undefined;
  const mesh = formsMesh(forms, (parts) => {
    if (parts.length > 1) members = parts;
  });
  let points: readonly IAutoMovieVector3[] | undefined;
  let height: number | undefined;
  let measured: number | undefined;
  let notes: string[] | undefined;
  return {
    mesh,
    get corners(): readonly IAutoMovieVector3[] {
      if (!points) {
        const { positions } = mesh;
        points = Array.from({ length: positions.length / 3 }, (_, k) => ({
          x: positions[3 * k]!,
          y: positions[3 * k + 1]!,
          z: positions[3 * k + 2]!,
        }));
      }
      return points;
    },
    get height(): number {
      if (height === undefined) {
        height = 0;
        for (const { y } of this.corners) if (y > height) height = y;
      }
      return height;
    },
    area(tell?: (reason: string) => void): number {
      if (measured === undefined) {
        measured = oneSidedArea(forms, (reason) => {
          notes ??= [];
          notes.push(reason);
        }, members ?? [mesh]);
        members = undefined;
      }
      if (tell && notes) for (const reason of notes) tell(reason);
      return measured;
    },
  };
}
