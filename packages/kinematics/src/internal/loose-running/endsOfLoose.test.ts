import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingInfluenceLaw,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { WORLD } from "../frame-moving/WORLD";
import type { IPasses } from "../leg-solving/IPasses";
import { readLaws } from "../outside-influence/readLaws";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { endsOfLoose } from "./endsOfLoose";
import { holdsOfLoose } from "./holdsOfLoose";
import { placeBegun } from "./placeBegun";

type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type ILaw = ReturnType<typeof readLaws>[number];

const LIFE = { start: 0, end: 2 };
const BLOCK: IAutoMovieRig = createBlockRig({
  id: "block",
  half: { x: 0.05, y: 0.05, z: 0.05 },
  mass: 2,
  sites: [],
});
/** A post from which a strap hangs, with a site between its two last points. */
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [
    {
      type: "cord",
      id: "strap",
      material: "surface",
      closed: false,
      radius: 0.01,
      density: 0.2,
      stretch: null,
      bend: 0,
      twist: 0,
      rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0),
      fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
    },
  ],
  sites: [
    {
      id: "low",
      material: "surface",
      on: {
        type: "loose",
        id: "strap",
        points: [
          { index: 1, weight: 0.25 },
          { index: 2, weight: 0.75 },
        ],
      },
      surface: { type: "point" },
    },
  ],
};
/** Two posts with straps that hang freely, a boom that is led and a stone that is free. */
const NAMES = ["one", "other", "boom", "stone"] as const;
const [ONE, OTHER, BOOM, STONE]: readonly number[] = [0, 1, 2, 3];

/** What a statement names, in short: links and points by their bodies, and weights. */
function shortOf(end: IEnd | null): unknown {
  if (end === null) return null;
  if (end.type === "link") return `link ${end.body}`;
  if (end.type === "points")
    return `points ${end.body}/${end.part}: ${[...end.points].join()}`;
  if (end.type === "along") return "along";
  return [
    end.rule?.type ?? "between",
    ...end.members.map((one) => [shortOf(one.end), one.weight]),
  ];
}

function play(law: IAutoMovieStagingInfluenceLaw): {
  readonly end: IEnd | null;
  readonly again: IEnd | null;
  readonly led: readonly AutoMoviePhysicsLooseSimulation.ILed[];
  readonly laws: readonly ILaw[];
  readonly findings: readonly IPasses.IFinding[];
} {
  const staging = {
    ...TRIAL_SETTING,
    id: "hangs",
    end: atMoment("end"),
    bodies: NAMES.map((id, index) =>
      placeBody(
        id,
        index < 2 ? HANGER : BLOCK,
        {
          place: {
            position: { x: index, y: 0, z: 0 },
            rotation: TRIAL_ORIGIN.rotation,
          },
        },
        index < 2,
      ),
    ),
    statements: [
      momentAt("begin", 0),
      momentAt("middle", 1),
      momentAt("end", 2),
      {
        type: "influence",
        id: "acts",
        when: spanOf(atMoment("begin"), atMoment("end")),
        law,
      } as const,
    ],
  };
  return withTimed(staging, (timed) => {
    const pieces: readonly IAutoMovieResolvedPieces[] = NAMES.map((_, body) => ({
      body,
      interval: LIFE,
      holder: -1,
      // The boom goes up by a metre in each second.
      place:
        body === BOOM
          ? lineCurve("place", 0, 2, [body, 0, 0], [body, 2, 0])
          : standCurve("place", [body, 0, 0], LIFE),
      attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [],
      still: new Float64Array(0),
    }));
    const findings: IPasses.IFinding[] = [];
    const tell = (finding: IPasses.IFinding): void => {
      findings.push(finding);
    };
    const moves = ({
      body,
      link,
      loose,
    }: AutoMoviePhysicsLooseSimulation.IPart): boolean =>
      body === STONE ||
      ((body === ONE || body === OTHER) && link === null && loose !== -1);
    const ends = endsOfLoose({
      timed,
      pieces,
      runs: [],
      interval: LIFE,
      begin: 0,
      moves,
      leads: (body) => body !== STONE,
      tell,
    });
    const frame = timed.staging.statements[3]!.frames[0]!;
    const isWay: boolean = law.type === "tie" && law.stretch === null;
    const end: IEnd | null = isWay
      ? ends.write(3, ["law", "a"], frame, WORLD.at)
      : null;
    const again: IEnd | null = isWay
      ? ends.write(3, ["law", "a"], frame, WORLD.at)
      : null;
    const laws: readonly ILaw[] = readLaws({
      timed,
      pieces,
      bodies: [ONE!, OTHER!, STONE!],
      owns: (body) => body === STONE,
      finds: moves,
      interval: LIFE,
      tell,
    });
    return { end, again, led: ends.led, laws, findings };
  });
}
const way = (a: IAutoMovieFrameReference): ReturnType<typeof play> =>
  play({ type: "tie", a, b: TRIAL_WORLD, length: 3, stretch: null });
function readAt(
  curve: IAutoMovieStagedCurve,
  second: number,
): readonly number[] {
  const values: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    "left",
    values,
  );
  return Array.from(values);
}

describe("Ends and frames on what is found in a run", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;
  const middle: IAutoMovieFrameReference = {
    type: "between",
    members: [
      { frame: onBody("one", "low"), weight: 1 },
      { frame: onBody("other", "low"), weight: 3 },
    ],
  };

  test("a rein in the middle between two straps hangs on the points of both", (): void => {
    const { end, led, findings } = way(middle);
    assert.deepEqual(findings, []);
    assert.deepEqual(shortOf(end), [
      "between",
      ["points 0/0: 1,2", 1],
      ["points 1/0: 1,2", 3],
    ]);
    assert.deepEqual(led, []);
  });

  test("the weighted end keeps its initial separation across a restart", () => {
    withTimed({
      ...TRIAL_SETTING, id: "weighted", end: atMoment("end"),
      bodies: [placeBody("one", HANGER, {}, true), placeBody("other", HANGER, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 2),
        {
          type: "relation", id: "keep", meet: "frames", during: spanOf(atMoment("begin"), atMoment("end")),
          a: TRIAL_WORLD, b: middle, hold: { x: { type: "kept", at: atMoment("begin") } },
        },
      ],
    }, (timed) => {
      const pieces = [0, 1].map((body): IAutoMovieResolvedPieces => ({
        body, interval: LIFE, holder: -1, coordinates: [], still: new Float64Array(),
        place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      }));
      const moves = (part: AutoMoviePhysicsLooseSimulation.IPart) => part.loose === 0;
      const ends = endsOfLoose({
        timed, pieces, runs: [], interval: LIFE, begin: 0, moves, leads: () => true,
        tell: (finding) => assert.fail(finding.reason),
      });
      const read = (start: number, kept: ReturnType<typeof holdsOfLoose>["kept"]) => {
        const states = [0, 1].map((body) => {
          const x = 4 * body + start;
          return {
            part: { body, loose: 0, link: null }, places: Float64Array.of(x, 0, 0, x, -0.5, 0, x, -1, 0),
            speeds: new Float64Array(9), rest: null, memory: new Float64Array(),
          };
        });
        const place = placeBegun(timed, pieces, states, start);
        const frame = timed.staging.statements[2]!.frames[1]!;
        near(place(frame)!.position.x, 3 + start, distance, "weighted end");
        return holdsOfLoose({ timed, moves, ends, kept, place, interval: { start, end: start + 1 } });
      };
      const first = read(0, []);
      const next = read(1, first.kept);
      for (const result of [first, next]) {
        assert.equal(result.holds.length, 1);
        assert.equal(result.kept.length, 1);
        near(result.kept[0]!.six[0]!, 3, distance, "kept separation");
      }
    });
  });

  test("a cable that aims at its load hangs on the boom, and the load only places it", (): void => {
    const { end, findings } = way({
      type: "aimed",
      from: onBody("boom"),
      axis: { x: 0, y: -1, z: 0 },
      toward: onBody("stone"),
    });
    assert.deepEqual(findings, []);
    assert.deepEqual(shortOf(end), ["aimed", ["link 2", 1], ["link 3", 0]]);
  });

  test("carried and aligned ends stay live on physics-moved members", (): void => {
    const aligned = way({
      type: "aligned",
      place: onBody("boom"),
      attitude: onBody("stone"),
    });
    assert.deepEqual(aligned.findings, []);
    assert.deepEqual(shortOf(aligned.end), ["aligned", ["link 2", 1], ["link 3", 0]]);

    const carried = way({
      type: "carried",
      frame: onBody("one", "low"),
      from: { type: "held", frame: onBody("boom"), at: atMoment("middle") },
      to: onBody("boom"),
    });
    assert.deepEqual(carried.findings, []);
    assert.deepEqual(shortOf(carried.end), [
      "carried",
      ["points 0/0: 1,2", 0],
      ["link 4", 0],
      ["link 2", 1],
    ]);
  });

  test("a common mass and a projection are handed over with all that bears them", (): void => {
    assert.deepEqual(
      shortOf(way({ type: "mass", bodies: ["boom", "stone"] }).end),
      ["mass", ["link 2", 2], ["link 3", 2]],
    );
    assert.deepEqual(
      shortOf(
        way({ type: "projected", from: onBody("stone"), onto: ["boom"] }).end,
      ),
      ["projected", ["link 3", 1], ["link 2", 1]],
    );
  });

  test("the world is one link, however often it is named", (): void => {
    const { end, again, led } = way(TRIAL_WORLD);
    assert.deepEqual([shortOf(end), shortOf(again)], ["link -1", "link -1"]);
    assert.equal(led.length, 1);
  });

  test("a place that stays from a later second follows its body until the run begins", (): void => {
    // The boom is led, so its place at the later second is known.
    const known = way({
      type: "held",
      frame: onBody("boom"),
      at: atMoment("middle"),
    });
    assert.deepEqual(known.findings, []);
    // One link stands for the frame, however often it is written.
    assert.deepEqual([shortOf(known.end), shortOf(known.again)], [
      "link 4",
      "link 4",
    ]);
    assert.equal(known.led.length, 1);
    near(
      readAt(known.led[0]!.move.place, 0.5)[1]!,
      1,
      distance,
      "the height of the boom at the stated second",
    );
    // The stone is only being found, so its place at the begin is taken.
    const { led, findings } = way({
      type: "held",
      frame: onBody("stone"),
      at: atMoment("middle"),
    });
    assert.deepEqual(
      findings.map(({ kind, severity, segments }) => [kind, severity, segments]),
      [["uncalculated", "warning", ["statements", 3, "law", "a"]]],
    );
    near(readAt(led[0]!.move.place, 1.5)[0]!, 3, distance, "its place");
  });

  test("a force between straps is handed over with their points, and so are the axes of a wind", (): void => {
    const push = play({
      type: "force",
      at: middle,
      in: TRIAL_WORLD,
      force: { x: 1, y: 0, z: 0 },
    });
    assert.deepEqual(push.findings, []);
    const [force] = push.laws;
    assert.ok(force?.type === "force" && force.at.type === "made");
    assert.deepEqual(
      force.at.members.map(({ frame, weight }) => [
        frame.type === "points" ? [frame.body, [...frame.weights]] : frame.type,
        weight,
      ]),
      [
        [[0, [0.25, 0.75]], 1],
        [[1, [0.25, 0.75]], 3],
      ],
    );
    const wind = play({
      type: "field",
      on: { bodies: ["stone"] },
      in: onBody("one", "low"),
      even: { x: 1, y: 0, z: 0 },
    });
    assert.deepEqual(wind.findings, []);
    const [field] = wind.laws;
    assert.ok(field?.type === "field" && field.in.type === "points");
    assert.deepEqual([field.on, field.in.body], [[STONE], ONE]);
  });
});
