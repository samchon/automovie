import type { IAutoMovieShotBound } from "@automovie/interface";
import { AutoMovieMotionFrame } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as dialogueShot from "../../../scaffold/production/src/examples/dialogueShot";
import { stage } from "../../../scaffold/production/src/examples/stage";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

const { moment } = AutoMovieMotionFrame;

/** The film of the example over an empty floor that lasts for two seconds. */
function emptyFilm(
  end: IAutoMovieShotBound,
  timing?: { start?: IAutoMovieShotBound; event?: IAutoMovieShotBound; constrainCut?: boolean },
): dialogueShot.IDialogue {
  const { sequence }: dialogueShot.IDialogue = dialogueShot.dialogueShot();
  const [entry] = sequence.entries;
  assert.ok(entry !== undefined && entry.type === "play" && entry.shot.type === "shot" && entry.shot.scene.type === "scene");
  const { declarations, staging } = stage({
    id: "emptyStaging",
    people: [],
    things: [],
    statements: [
      ...(timing === undefined ? [] : [{
        type: "instant" as const,
        id: "reply",
        bounds: [{ after: moment("start"), least: 1, most: 1 }],
      }]),
      {
        type: "instant",
        id: "cut",
        at: { type: "second", second: 2 },
        ...(timing?.constrainCut ? { bounds: [{ after: moment("reply"), least: 1 }] } : {}),
      },
    ],
    end: moment("cut"),
  });
  return {
    declarations,
    sequence: {
      ...sequence,
      entries: [
        {
          ...entry,
          shot: {
            ...entry.shot,
            scene: { ...entry.shot.scene, staging },
            subjects: [],
            source: { start: timing?.start ?? entry.shot.source.start, end },
            ...(timing?.event === undefined ? {} : {
              events: [{ id: "arrival", at: timing.event, kind: "arrival", subjects: ["floor"] }],
            }),
          },
        },
      ],
    },
  };
}

function compile(...args: Parameters<typeof emptyFilm>): void {
  compileShippedExample("dialogueShot", { dialogueShot: (): dialogueShot.IDialogue => emptyFilm(...args) });
}

function reply(offset: number): IAutoMovieShotBound {
  return { type: "moment", path: ["reply"], passes: [], side: "at", offset };
}

describe("the examples of a new production", (): void => {
  test("dialogueShot admits its declarations, schedule, and opening-pose film preparation", (): void => {
    compileShippedExample("dialogueShot", dialogueShot);
  });

  test("the check admits a shot inside its staging and refuses one that overruns it", (): void => {
    compile({ type: "second", seconds: 2 });
    assert.throws((): void => compile({ type: "second", seconds: 99 }), /runs from 0 s to 99 s/u);
  });

  test("the check refuses a shot that ends at a moment its staging lacks", (): void => {
    assert.throws(
      (): void => compile({ type: "moment", path: ["missing"], passes: [], side: "at", offset: 0 }),
      /no moment with this name/u,
    );
  });

  test("both shot bounds keep the moment one second after the start and its offset", (): void => {
    compile(reply(0.5), {});
    compile({ type: "second", seconds: 2 }, { start: reply(-0.5) });
    assert.throws((): void => compile(reply(2), {}), /offset leads to 3 s/u);
  });

  test("the cut keeps its lower bound and the event must precede the cut", (): void => {
    const end: IAutoMovieShotBound = { type: "second", seconds: 2 };
    compile(end, { constrainCut: true });
    compile(end, { event: reply(0) });
    assert.throws((): void => compile(end, { event: reply(1) }), /Event outside the half-open source/u);
  });
});
