import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieStagingBody } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import type { IStagedCase } from "./IStagedCase";
import type { handCase } from "./handCase";
import { tilted } from "../../../internal/whole-body/tilted";

/** Two posts beside the seat, as high as the arms of a chair, on which hands bear. */
export namespace chairArms {
  /** The case with the posts beside the hips, or some metres ahead of the origin. */
  export function beside(shown: IStagedCase, z: number = 0): IStagedCase {
    const post = (side: AutoMovieHumanSide): IAutoMovieStagingBody => placeBox({
      id: `${side} arm`, half: { x: 0.03, y: 0.33, z: 0.2 }, mass: null, at: { x: side === "left" ? 0.3 : -0.3, y: 0.33, z: z + 0.1 },
    });
    return {
      name: shown.name,
      stage: (person) => {
        const { bodies, ...stage } = shown.stage(person);
        return { ...stage, bodies: [...bodies, ...SIDES.map(post)] };
      },
    };
  }

  /** Both palms on the posts, as `meets` of a position. */
  export function palms(): NonNullable<handCase.IStroke["meets"]> {
    return SIDES.map((side) => [`${side}Palm`, top(side), tilted(35)] as const);
  }

  /** Both palms on the thighs. */
  export function onThighs(): NonNullable<handCase.IStroke["meets"]> {
    return SIDES.map((side) => [`${side}Palm`, facing(onPart("a", `${side}ThighFront`)), tilted(50)] as const);
  }

  function top(side: AutoMovieHumanSide): IAutoMovieFrameReference {
    return facing(onPart(`${side} arm`, "top"));
  }

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}
