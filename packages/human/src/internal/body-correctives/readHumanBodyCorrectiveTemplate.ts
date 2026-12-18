import { HUMAN_BODY_WEIGHTS_SOMA } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import type { IHumanBodyWeightTemplate } from "../body-weights/IHumanBodyWeightTemplate";
import { decodeHumanBodyWeightSource } from "../body-weights/decodeHumanBodyWeightSource";
import { foldHumanBodyWeightRows } from "../body-weights/foldHumanBodyWeightRows";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "./HUMAN_BODY_CORRECTIVES_SOMA";
import type { IHumanBodyCorrectiveTemplate } from "./IHumanBodyCorrectiveTemplate";
import { decodeHumanBodyCorrectiveSource } from "./decodeHumanBodyCorrectiveSource";

/**
 * Read SOMA-X's corrective network on its template, decoded on first use.
 *
 * Its twist joints count as their segments, as in `soma/body/soma.py`
 * `_repose_public_bind_pose` (NVIDIA SOMA-X 01ab5b5, Apache-2.0).
 */
export function readHumanBodyCorrectiveTemplate(): IHumanBodyCorrectiveTemplate {
  const cached: IHumanBodyCorrectiveTemplate | undefined = cache.get(
    HUMAN_BODY_CORRECTIVES_SOMA,
  );
  if (cached !== undefined) return cached;
  const { joints: source }: IHumanBodyWeightSource = HUMAN_BODY_WEIGHTS_SOMA;
  const kept: number[] = [];
  const folds: number[] = source.map(
    ({ carrier }: IHumanBodyWeightSource.IJoint, i: number): number =>
      /Twist\d$/u.test(carrier) ? -1 : kept.push(i) - 1,
  );
  source.forEach(({ parent }: IHumanBodyWeightSource.IJoint, i: number): void => {
    if (folds[i] === -1) folds[i] = folds[parent]!;
  });
  const template: IHumanBodyWeightTemplate = decodeHumanBodyWeightSource(
    HUMAN_BODY_WEIGHTS_SOMA,
  );
  const rows: IHumanBodyWeightRows = foldHumanBodyWeightRows(
    template.joints,
    folds,
  );
  const read: IHumanBodyCorrectiveTemplate = {
    joints: kept.map(
      (i: number): IHumanBodyWeightSource.IJoint => ({
        ...source[i]!,
        parent: folds[source[i]!.parent] ?? -1,
      }),
    ),
    folds,
    rows,
    indices: template.indices,
    network: {
      vertices: rows.starts.length - 1,
      ...decodeHumanBodyCorrectiveSource(HUMAN_BODY_CORRECTIVES_SOMA),
      blend: {
        starts: rows.starts,
        columns: Uint32Array.from(rows.slots),
        values: rows.weights,
      },
    },
  };
  cache.set(HUMAN_BODY_CORRECTIVES_SOMA, read);
  return read;
}

const cache: WeakMap<object, IHumanBodyCorrectiveTemplate> = new WeakMap();
