import type { IAutoMovieBlendshapeChannel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";
import { prepareHumanCapturePhrase } from "./prepareHumanCapturePhrase";

test("the lips are sealed at the /p/ of the line and apart at the /k/ after it", (): void => {
  const phrase: IHumanCapturePhrase = prepareHumanCapturePhrase();
  function sealed(frame: number): number {
    return phrase.at(frame).blendshapes!.find(
      ({ channel }: IAutoMovieBlendshapeChannel): boolean => channel === "mouthClose",
    )?.weight ?? 0;
  }
  // The four phonemes of "packed" share frames 4 to 14 evenly.
  assert.equal(sealed(5), 1);
  assert.equal(sealed(10), 0);
});
