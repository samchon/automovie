import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeShuttlecock as Shuttlecock } from "../ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeDart as Dart } from "./AutoMovieArchetypeDart";
import { AutoMovieArchetypeLacrosseCrosse as LacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeRacket as Racket } from "./AutoMovieArchetypeRacket";
import { AutoMovieArchetypeRunnerSled as RunnerSled } from "./AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeSkateboard as Skateboard } from "./AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSki as Ski } from "./AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard as Snowboard } from "./AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard as Surfboard } from "./AutoMovieArchetypeSurfboard";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-5,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares shuttlecock, dart and lacrosse crosse parts with exact contacts and masses", () => {
  readPart(Shuttlecock.part(), (cock) => {
    cock.stands("face", [0, 0, 0], [0, -1, 0]);
    cock.stands("grip", [0, 0.01325, 0], [0, -1, 0]);
    near(cock.weigh().mass, 0.00512, "shuttlecock mass");
    assert.deepEqual(cock.sites(), ["face", "grip"]);
  });

  readPart(Dart.part(), (dart) => {
    dart.stands("tail", [0, 0, 0], [0, -1, 0]);
    dart.stands("tip", [0, 0.1525, 0], [0, 1, 0]);
    near(dart.weigh().mass, 0.022, "dart mass");
    assert.deepEqual(dart.sites(), ["grip", "tail", "tip"]);
  });

  readPart(LacrosseCrosse.part(), (crosse) => {
    near(crosse.weigh().mass, 0.28, "crosse mass");
    assert.ok(crosse.sites().includes("blade"));
    assert.ok(crosse.sites().includes("grip"));
    assert.ok(crosse.sites().includes("pocket"));
    assert.ok(crosse.sites().includes("scoop"));
    assert.ok(crosse.sites().includes("lace0"));
  });
});

test("declares all five racket kinds across strung, blade and core builds", () => {
  const fixture = openPartFixture({
    tennis: Racket.part({ kind: "tennis" }),
    badminton: Racket.part({ kind: "badminton" }),
    squash: Racket.part({ kind: "squash" }),
    tableTennis: Racket.part({ kind: "tableTennis" }),
    padel: Racket.part({ kind: "padel" }),
  });
  try {
    assert.ok(fixture.sites("tennis").includes("throat"));
    assert.ok(!fixture.sites("badminton").includes("throat"));
    for (const id of ["tennis", "badminton", "squash", "tableTennis", "padel"] as const) {
      for (const site of ["grip", "face", "sweetSpot"]) {
        assert.ok(fixture.sites(id).includes(site), `${id} missing ${site}`);
      }
      assert.ok(fixture.weigh(id).mass > 0, `${id} mass`);
    }
  } finally {
    fixture.close();
  }
});

test("declares skateboard, ski, snowboard, surfboard and runner sled with controls and variants", () => {
  const boards = openPartFixture({
    board: Skateboard.part(),
    sled: RunnerSled.part(),
  });
  try {
    near(boards.extent("board").min.y, 0, "skateboard stands on wheels", 1e-4);
    near(boards.extent("sled").min.y, 0, "runners on snow", 1e-4);
  } finally {
    boards.close();
  }

  readPart(Skateboard.part(), (board) => {
    near(board.weigh().mass, 3, "skateboard mass");
    assert.ok(board.sites().includes("frontStance"));
    assert.ok(board.sites().includes("rearStance"));
    assert.ok(board.sites().includes("tailStance"));
    assert.ok(board.sites().includes("frontLeftWheelRest"));
    board.refuses({ frontLean: 46 }, { backLean: -46 });
  });

  readPart(Ski.part(), (ski) => {
    assert.ok(ski.weigh().mass > 1, "ski mass");
    assert.deepEqual(ski.sites(), ["leftEdge", "rest", "rightEdge", "stance"]);
    ski.refuses({ heelLift: 55 });
  });

  readPart(Snowboard.part({ goofy: true }), (sb) => {
    near(sb.weigh().mass, 3, "snowboard mass");
    assert.deepEqual(sb.sites(), ["frontBinding", "leftEdge", "rearBinding", "rightEdge", "top"]);
    sb.refuses({ frontStrap: 150 });
  });

  readPart(
    Surfboard.part({
      fins: "thruster",
      frontFoot: 0.36,
      rearFoot: 0.36,
      palmAhead: 0.3,
      palmSpacing: 0.3,
      proneBehind: 0.15,
    }),
    (surf) => {
      assert.ok(surf.weigh().mass > 3, "board + 3 fins");
      for (const site of [
        "top",
        "rail",
        "leftRail",
        "rightRail",
        "prone",
        "leftPush",
        "rightPush",
        "frontStance",
        "rearStance",
      ]) {
        assert.ok(surf.sites().includes(site), `missing ${site}`);
      }
    },
  );

  readPart(RunnerSled.part(), (sled) => {
    assert.deepEqual(sled.sites(), ["leftFoot", "leftRail", "rightFoot", "rightRail", "top"]);
    const rest = sled.port("leftFoot").at;
    const turned = sled.port("leftFoot", { steering: 4 }).at;
    assert.ok(turned[2] < rest[2], "steering bar turns left foot");
    sled.refuses({ steering: 6 });
  });
});

test("keeps mass, places and size of glide and racquet parts in high detail", () =>
  assertHighDetailKeeps({
    shuttlecock: Shuttlecock.part(),
    dart: Dart.part(),
    lacrosseCrosse: LacrosseCrosse.part(),
    tennis: Racket.part({ kind: "tennis" }),
    tableTennis: Racket.part({ kind: "tableTennis" }),
    padel: Racket.part({ kind: "padel" }),
    skateboard: Skateboard.part(),
    ski: Ski.part(),
    snowboard: Snowboard.part(),
    surfboard: Surfboard.part({ fins: "thruster" }),
    runnerSled: RunnerSled.part(),
  }));
