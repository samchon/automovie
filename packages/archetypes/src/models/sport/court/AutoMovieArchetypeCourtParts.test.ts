import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBasketballHoop as BasketballHoop } from "./AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeBowlingLane as BowlingLane } from "./AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable as CueTable } from "./AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt as PadelCourt } from "./AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt as SquashCourt } from "./AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable as TableTennisTable } from "./AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeTennisNet as TennisNet } from "./AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVaultingTable as VaultingTable } from "./AutoMovieArchetypeVaultingTable";
import { AutoMovieArchetypeVolleyballNet as VolleyballNet } from "./AutoMovieArchetypeVolleyballNet";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-4,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares basketball hoop, bowling lane, cue table and vaulting table parts", () => {
  readPart(
    BasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 }, hemLoops: true }),
    (hoop) => {
      near(hoop.weigh().mass, 40, "basketball hoop mass");
      for (const site of ["board", "rimMouth", "rimGrip", "leftRimGrip", "rightRimGrip", "loop0"]) {
        assert.ok(hoop.sites().includes(site), `missing ${site}`);
      }
      near(hoop.port("rimMouth").at[1], 3.05 - 0.009, "rim mouth height");
    },
  );

  readPart(BowlingLane.part(), (lane) => {
    near(lane.weigh().mass, 1000, "bowling lane mass");
    for (const site of ["approach", "lane", "leftGutter", "rightGutter", "foulLine", "pin1", "pin10"]) {
      assert.ok(lane.sites().includes(site), `missing ${site}`);
    }
    lane.stands("foulLine", [0, 0, 0], [0, 0, 1]);
  });

  readPart(CueTable.part(), (table) => {
    near(table.weigh().mass, 300, "cue table mass");
    assert.deepEqual(table.sites(), [
      "footLeftPocket",
      "footRail",
      "footRightPocket",
      "headLeftPocket",
      "headRail",
      "headRightPocket",
      "leftPocket",
      "leftRail",
      "rightPocket",
      "rightRail",
      "top",
    ]);
  });

  readPart(VaultingTable.part({ kind: "women" }), (vault) => {
    near(vault.weigh().mass, 80, "vaulting table mass");
    assert.deepEqual(vault.sites(), ["top"]);
    near(vault.port("top").at[1], 1.25, "women vaulting table height");
  });
});

test("declares padel court, squash court, table tennis table, tennis net and volleyball net parts", () => {
  readPart(PadelCourt.part(), (padel) => {
    near(padel.weigh().mass, 8000, "padel court mass");
    assert.deepEqual(padel.sites(), ["end", "far", "net"]);
    near(padel.port("net").at[1], 0.88, "padel net height");
  });

  readPart(SquashCourt.part(), (squash) => {
    near(squash.weigh().mass, 20000, "squash court mass");
    assert.deepEqual(squash.sites(), ["back", "face", "t", "tin"]);
    near(squash.port("tin").at[1], 0.48, "squash tin height");
  });

  readPart(TableTennisTable.part(), (tt) => {
    near(tt.weigh().mass, 130, "table tennis table mass");
    assert.deepEqual(tt.sites(), ["end", "far", "net", "top"]);
    near(tt.port("top").at[1], 0.76, "table tennis surface height");
    near(tt.port("net").at[1], 0.9125, "table tennis net top");
  });

  readPart(TennisNet.part({ hemEdges: true }), (tennis) => {
    near(tennis.weigh().mass, 30, "tennis net mass");
    for (const site of ["top", "leftPost", "rightPost", "hemStrap", "hemCordLeft", "hemPostRight"]) {
      assert.ok(tennis.sites().includes(site), `missing ${site}`);
    }
    near(tennis.port("top").at[1], 0.914, "tennis net centre height");
  });

  readPart(VolleyballNet.part({ net: "women", hemEdges: true }), (vb) => {
    near(vb.weigh().mass, 40, "volleyball net mass");
    for (const site of ["top", "leftPost", "rightPost", "hemTop", "hemFootLeft", "hemFootRight"]) {
      assert.ok(vb.sites().includes(site), `missing ${site}`);
    }
    near(vb.port("top").at[1], 2.24, "women volleyball net height");
  });
});

test("keeps mass, places and size of sport court parts in high detail", () =>
  assertHighDetailKeeps({
    basketballHoop: BasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 } }),
    bowlingLane: BowlingLane.part(),
    cueTable: CueTable.part(),
    padelCourt: PadelCourt.part(),
    squashCourt: SquashCourt.part(),
    tableTennisTable: TableTennisTable.part(),
    tennisNet: TennisNet.part(),
    vaultingTable: VaultingTable.part(),
    volleyballNet: VolleyballNet.part(),
  }));
