import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanCanonicalBindOf } from "../../canonical-body/canonical-bind/humanCanonicalBindOf";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanCalibrationRig } from "../../model/humanCalibrationRig";
import type { humanFinding } from "../../model/humanFinding";
import { humanParameterRig } from "../../model/humanParameterRig";
import { drawHumanFace } from "../../profile-loft/face/drawHumanFace";
import { standHumanDrawing } from "../../profile-loft/standHumanDrawing";
import { HUMAN_DRAWN_JOINTS } from "./HUMAN_DRAWN_JOINTS";
import type { IDrawnFoot } from "./IDrawnFoot";
import { measureDrawnFoot } from "./measureDrawnFoot";

type IObservation = IAutoMovieHumanInput.IObservation;

/**
 * Stand the package's drawn body on its own joints, for its skin and for the
 * motion that it plays.
 *
 * A person of the same measurements has bones of other lengths. A motion solved
 * on that person turns the drawn body rightly, but its feet leave the floor. The
 * observations let the compiler solve the motion on the drawn joints instead
 * (`IAutoMovieHumanInput.observations`).
 *
 * The feet are measured on the drawing, since the floor is found by them. The
 * girths and the trunk's sections stay those of the measurements.
 *
 * @param parameters The person that places the joints which the drawing leaves
 *   out.
 * @param producer Name of the caller in a refusal.
 * @returns The skeleton and the bind of the skin, and the joints twice: in the T
 *   posture with their calipers, and in the posture of the drawing, where a skin
 *   binds to them.
 */
export function standDrawnHuman(
  parameters: IAutoMovieHumanParameters,
  producer: string,
): IAutoMovieResult<{
  skeleton: IAutoMovieHumanSharedSkeleton;
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  observations: readonly IObservation[];
}, ReturnType<typeof humanFinding>, null> {
  const { bones } = humanCanonicalBindOf({
    ...parameters, body: { ...parameters.body, anatomy: AutoMovieHumanBodyAnatomy.resolve(parameters) },
  });
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
  const { landmarks } = drawHumanFace(HUMAN_DRAWN_JOINTS, body, humanHeadAnatomyResolve(parameters, body));
  const drawn: ReturnType<typeof humanCalibrationRig> =
    humanCalibrationRig(standHumanDrawing(HUMAN_DRAWN_JOINTS, landmarks, bones), producer);
  if (!drawn.success) return drawn;
  const measured: ReturnType<typeof humanParameterRig> = humanParameterRig(parameters);
  if (!measured.success) return measured;

  const { skeleton, bind, canonical, native } = drawn.value;
  const known: ReadonlyMap<string, IObservation> = new Map(
    measured.value.observations.map((row): [string, IObservation] => [row.joint, row]));
  const ends: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    canonical.map(({ joint, toward }): [string, IAutoMovieVector3] => [joint, toward!]));
  const foot: IDrawnFoot = measureDrawnFoot(HUMAN_DRAWN_JOINTS, body);
  return { success: true, value: { skeleton, bind, observations: [...canonical.map((row): IObservation => {
    const { radius, section, wristRadius, foot: calipers }: IObservation = known.get(row.joint)!;
    return {
      ...row, source: "Drawn body", radius,
      ...(section && { section }),
      ...(wristRadius !== undefined && { wristRadius }),
      ...(calipers && { foot: footOf(row, ends) }),
    };
  }), ...native.map((row): IObservation => ({ ...row, source: "Drawn body" }))] } };

  /** The measured foot under one ankle. The right foot reflects the left. */
  function footOf({ joint, center }: IObservation, tips: typeof ends): IAutoMovieHumanInput.IFoot {
    const side: "left" | "right" = joint.startsWith("left") ? "left" : "right";
    const place = ({ station, middle }: IDrawnFoot.ISpan): IAutoMovieVector3 => ({
      x: center.x + (side === "left" ? middle : -middle), y: center.y + foot.floor, z: center.z + station,
    });
    return {
      heel: { ...place(foot.heel), x: tips.get(`${side}HalluxDistal`)!.x },
      heelMiddle: place(foot.heel), heelBreadth: foot.heel.breadth,
      ballMiddle: place(foot.ball), ballBreadth: foot.ball.breadth,
    };
  }
}
