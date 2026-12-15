import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningSweep,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreFraming } from "../../film/camera/AutoMovieCoreFraming";
import { requireOpening } from "../built-topology/requireOpening";
import { environmentWorldMatrices } from "./environmentWorldMatrices";
import { requireEnumerableTravel } from "./requireEnumerableTravel";
import { restingFrame } from "./restingFrame";
import { sweptCornerBounds } from "./sweptCornerBounds";

export function openingSweepEnvelope(
  environment: IAutoMovieBuiltEnvironment,
  openingId: string,
): IAutoMovieOpeningSweep[] {
  const opening: IAutoMovieBuiltOpening = requireOpening(
    environment,
    openingId,
  );
  const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
  if (operation === undefined) return [];
  const staged: number[][] = environmentWorldMatrices(environment);
  return operation.panels.map(
    (panel: IAutoMovieMovablePanel): IAutoMovieOpeningSweep => {
      requireEnumerableTravel(environment, panel);
      const base: number[] = restingFrame(environment, staged, panel);
      const corners: IAutoMovieVector3[] = [
        { x: 0, y: 0, z: 0 },
        { x: panel.width, y: 0, z: 0 },
        { x: panel.width, y: panel.height, z: 0 },
        { x: 0, y: panel.height, z: 0 },
      ];
      const swept: IAutoMovieSubjectBox = AutoMovieCoreFraming.unionSubjectBoxes(
        corners.map(
          (corner: IAutoMovieVector3): IAutoMovieSubjectBox =>
            sweptCornerBounds(base, panel.motion, corner),
        ),
      )!;
      return {
        panel: panel.id,
        element: panel.element,
        min: swept.min,
        max: swept.max,
      };
    },
  );
}
