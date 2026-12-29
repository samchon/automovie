import assert from "node:assert/strict";
import { test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigAsking } from "./AutoMovieKinematicsRigAsking";

test("no declared relation needs no link geometry on either rig", () => {
  for (const source of [CLOTHED_RIG, EXCAVATOR_RIG]) {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: { ...source, relations: [] } }));
    let visits = 0;
    const watched = { ...rig, get links() { ++visits; return rig.links; } };
    assert.deepEqual(acceptStaged(AutoMovieKinematicsRigAsking.askRelations({ rig: watched })), []);
    assert.equal(visits, 0);
  }
});
