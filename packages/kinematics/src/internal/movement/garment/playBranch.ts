import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { retainedPropsOf } from "../../performance/retainedProps";
import type { IPlayedMaterial } from "../../playback/IPlayedMaterial";
import { bindMaterial } from "../../playback/bindMaterial";
import { playMaterials } from "../../playback/playMaterials";
import type { IGarmentBranch } from "./IGarmentBranch";
import { replayCovers } from "./replayCovers";

/**
 * Show a worked garment in the performance that staged it, with every garment over it
 * resting on it as it was worked.
 *
 * @param subject The prop that is the garment.
 */
export function playBranch(
  reader: Reader,
  subject: string,
  { keys, solved }: IGarmentBranch,
): IAutoMovieResult<Reader, IAutoMovieConstraintError, null> {
  const props = retainedPropsOf(reader);
  // Without a new solve the staged garments are the shown ones.
  if (!solved || !props?.materials) return { success: true, value: reader };
  const covers = replayCovers(props.materials, solved.input.domain.id, {
    keys,
    solved,
  });
  if (!covers.success) return covers;
  const materials = new Map(props.materials);
  const played: Map<string, IPlayedMaterial> = new Map();
  for (
    const [id, branch] of
    [[subject, { keys, solved }] as const, ...covers.value]
  ) {
    const { input, below, history } = branch.solved;
    const soft = props.declarations.find((row) => row.id === id)?.soft;
    // The keys of a worn garment are its solved steps. Those of any other cloth may show more.
    played.set(
      id,
      bindMaterial(
        input,
        history,
        soft?.type === "clothFollow" ? soft.wearer : undefined,
        input.worn ? undefined : branch.keys,
      ),
    );
    materials.set(id, { ...materials.get(id), input, below });
  }
  const opening = reader.read({ filmSecond: reader.interval.start });
  const performers = new Set(opening.value?.performers.map((row) => row.id));
  return {
    success: true,
    value: playMaterials(
      reader,
      props.declarations,
      performers,
      played,
      materials,
    ),
  };
}
