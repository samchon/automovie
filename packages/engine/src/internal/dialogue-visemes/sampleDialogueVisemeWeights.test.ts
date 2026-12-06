import type {
  IAutoMovieDialogueVisemeTimeline,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionViseme,
} from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { joinDialogueVisemes } from "./joinDialogueVisemes";
import { phonemesToVisemes } from "./phonemesToVisemes";
import { sampleDialogueVisemeWeights } from "./sampleDialogueVisemeWeights";

/** The largest change of any viseme weight between neighbouring 24 fps frames. */
function largestStep(
  timeline: IAutoMovieDialogueVisemeTimeline,
  from: number,
  to: number,
): number {
  let largest: number = 0;
  let previous: IAutoMovieHumanVisemeWeights | undefined;
  for (let frame: number = from; frame <= to; ++frame) {
    const current: IAutoMovieHumanVisemeWeights =
      sampleDialogueVisemeWeights({
        timeline,
        frame,
        fps: 24,
      });
    if (previous !== undefined)
      for (const key of new Set([
        ...Object.keys(current),
        ...Object.keys(previous),
      ]) as Set<keyof IAutoMovieHumanVisemeWeights>)
        largest = Math.max(
          largest,
          Math.abs((current[key] ?? 0) - (previous[key] ?? 0)),
        );
    previous = current;
  }
  return largest;
}

describe("sampleDialogueVisemeWeights", (): void => {
  test("phonemes take equal shares of their chunk, and the coarticulated weights blend neighbouring visemes without jumps", (): void => {
    function timeline(
      chunks: IAutoMovieProductionPhonemeChunk[],
      samples: number,
    ): IAutoMovieDialogueVisemeTimeline {
      const visemes: IAutoMovieProductionViseme[] =
        phonemesToVisemes({
          chunks,
        });
      const joined: ReturnType<typeof joinDialogueVisemes> =
        joinDialogueVisemes({
          line: {
            id: "line",
            text: "line",
            language: "en",
            speaker: "ann",
            startFrame: 0,
            endFrame: Math.ceil((samples * 24) / 48_000),
          },
          bindings: [{ speaker: "ann", actor: "ann-node" }],
          visemes,
          sourceSampleRate: 48_000,
          fps: 24,
        });
      if (joined.timeline === null) throw new Error("the join did not run");
      return joined.timeline;
    }
    function heaviest(weights: IAutoMovieHumanVisemeWeights): string {
      return Object.entries(weights).reduce(
        (best: [string, number], entry: [string, number | undefined]) =>
          (entry[1] ?? 0) > best[1] ? [entry[0], entry[1] ?? 0] : best,
        ["", -1],
      )[0];
    }

    const plain: IAutoMovieProductionViseme[] =
      phonemesToVisemes({
        chunks: [{ phonemes: "ama", startSample: 0, endSample: 24_000 }],
      });
    const stressed: IAutoMovieProductionViseme[] =
      phonemesToVisemes({
        chunks: [{ phonemes: "ˈama", startSample: 0, endSample: 24_000 }],
      });
    function shares(visemes: IAutoMovieProductionViseme[]): number[][] {
      return visemes.map((v: IAutoMovieProductionViseme): number[] => [
        v.startSample,
        v.endSample,
      ]);
    }
    assert.deepEqual([shares(plain), shares(stressed)], [
        [
          [0, 8_000],
          [8_000, 16_000],
          [16_000, 24_000],
        ],
        [
          [0, 8_000],
          [8_000, 16_000],
          [16_000, 24_000],
        ],
      ], "each phoneme of /ama/ takes 8 000 samples, stressed or not");

    const ama: IAutoMovieDialogueVisemeTimeline = timeline(
      [{ phonemes: "ama", startSample: 0, endSample: 24_000 }],
      24_000,
    );
    function sample(frame: number): IAutoMovieHumanVisemeWeights {
      return sampleDialogueVisemeWeights({
        timeline: ama,
        frame,
        fps: 24,
      });
    }
    const onM: IAutoMovieHumanVisemeWeights = sample(6);
    const onA: IAutoMovieHumanVisemeWeights = sample(2);
    const total: number = Object.values(onM).reduce(
      (sum: number, w: number | undefined): number => sum + (w ?? 0),
      0,
    );
    assert.ok(heaviest(onM) === "PP" &&
        heaviest(onA) === "aa" &&
        JSON.stringify(sample(6)) === JSON.stringify(onM) &&
        Math.abs(total - 1) <= 1e-12, "PP leads on /m/, aa leads on /a/, and sampling is pure");

    // Three frames per phoneme at 24 fps and 48 kHz: 6 000 samples each.
    const symbols: string[] = ["p", "a", "f", "i", "m", "u", "b", "o", "v", "e"];
    const line: IAutoMovieDialogueVisemeTimeline = timeline(
      symbols.map(
        (phonemes: string, index: number): IAutoMovieProductionPhonemeChunk => ({
          phonemes,
          startSample: index * 6_000,
          endSample: (index + 1) * 6_000,
        }),
      ),
      symbols.length * 6_000,
    );
    let largest: number = 0;
    let previous: IAutoMovieHumanVisemeWeights | undefined;
    for (let frame: number = -6; frame <= symbols.length * 3 + 6; ++frame) {
      const current: IAutoMovieHumanVisemeWeights =
        sampleDialogueVisemeWeights({
          timeline: line,
          frame,
          fps: 24,
        });
      if (previous !== undefined)
        for (const key of new Set([
          ...Object.keys(current),
          ...Object.keys(previous),
        ]) as Set<keyof IAutoMovieHumanVisemeWeights>)
          largest = Math.max(
            largest,
            Math.abs((current[key] ?? 0) - (previous[key] ?? 0)),
          );
      previous = current;
    }
    assert.ok(largest > 0 && largest <= 0.5, "no weight changes by more than 0.5 between neighbouring frames");

    // A bilabial beside a labiodental is the fastest pair of time constants.
    const clusters: string[] = ["a", "m", "f", "a", "p", "v", "o"];
    const clustered: IAutoMovieDialogueVisemeTimeline = timeline(
      clusters.map(
        (phonemes: string, index: number): IAutoMovieProductionPhonemeChunk => ({
          phonemes,
          startSample: index * 6_000,
          endSample: (index + 1) * 6_000,
        }),
      ),
      clusters.length * 6_000,
    );
    assert.ok(largestStep(clustered, -6, clusters.length * 3 + 6) <= 0.5, "a bilabial beside a labiodental changes no weight by more than 0.5 per frame");

    // A three-frame /a/ between two /m/ opens on its own frames.
    const mam: IAutoMovieDialogueVisemeTimeline = timeline(
      [
        { phonemes: "m", startSample: 0, endSample: 6_000 },
        { phonemes: "a", startSample: 6_000, endSample: 12_000 },
        { phonemes: "m", startSample: 12_000, endSample: 18_000 },
      ],
      18_000,
    );
    assert.ok([4, 5].every(
        (frame: number): boolean =>
          heaviest(
            sampleDialogueVisemeWeights({
              timeline: mam,
              frame,
              fps: 24,
            }),
          ) === "aa",
      ), "aa leads on both frames nearest the vowel's centre between two bilabials");
  });
});
