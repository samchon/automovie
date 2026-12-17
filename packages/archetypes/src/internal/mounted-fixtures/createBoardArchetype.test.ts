import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createBoardArchetype } from "./createBoardArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;
const INCH: number = AutoMovieArchetypeUnits.INCH;

test("hangs a whiteboard's base at 915 mm with its tray 3 1/8 in out, and the others on the floor line", (): void => {
  const white = requireArchetypeFixture(createBoardArchetype({ kind: "whiteboard" }, 3));
  near(archetypeExtent(white, "y", ["board"]).low, 0.915);
  near(white.affordance("tray").frame.translation.z, (3 + 1 / 8) * INCH);
  near(archetypeExtent(requireArchetypeFixture(createBoardArchetype({ kind: "blackboard" }, 3)), "y", ["board"]).low, 0);
  const notice = requireArchetypeFixture(createBoardArchetype({ kind: "noticeBoard" }, 3));
  assert.ok(notice.affordances.every((affordance): boolean => affordance.id !== "tray"));
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
