import type { IAutoMovieEnvironmentRoomViews, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentLayout } from "./environmentLayout";
import { roomViews } from "./roomViews";

type Building = Extract<IEnvironmentInput["source"]["entries"][number]["content"], { type: "building" }>;

const LIMITS: IAutoMovieEnvironmentRoomViews.ILimits = {
  spacing: 0.5,
  reach: { minimum: 0.3, maximum: 8 },
  incidence: (75 * Math.PI) / 180,
  field: (35 * Math.PI) / 180,
  clearance: 0.25,
  candidates: 48,
};
const ROOM = "yard/house/low/loft";

/** A corner room of 0.2 m walls, whose clear plan is an L of 0.1 m less on each side. */
function corner(openings: Building["levels"][number]["openings"] = []): IEnvironmentState {
  const vertices = [[0, 0], [6, 0], [6, 3], [3, 3], [3, 6], [0, 6]].map(([x, z]) => ({ x: x!, z: z! }));
  return environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
    { type: "place", id: "house", place: {}, content: { type: "building", wallThickness: 0.2, slabThickness: 0.1,
      finish: { color: "#ffffff" }, levels: [{ id: "low", height: 3, rooms: [
        { id: "loft", outline: { type: "polygon", vertices } }], openings }] } }] } },
  digestTestContent, (fault) => assert.fail(fault));
}
const refuse = (fault: EnvironmentFault): never => assert.fail(fault);
/** 2.8 m wide wings along both axes. */
const inside = ({ x, z }: IAutoMovieVector3): boolean =>
  x > 0.1 && z > 0.1 && ((x < 5.9 && z < 2.9) || (x < 2.9 && z < 5.9));

describe("roomViews", () => {
  it("reads both wings of a corner room from eyes that stand in it", () => {
    const { views, area, read, unread } = roomViews(corner(), ROOM, LIMITS, refuse);
    // Floor and ceiling of 5.8 by 2.8 and 2.8 by 3 m, and 23.2 m of wall 3 m high.
    assert.ok(Math.abs(area - (2 * (5.8 * 2.8 + 2.8 * 3) + 23.2 * 3)) < 1e-9);
    assert.deepEqual(unread, []);
    assert.equal(read, area);
    assert.ok(views.length > 0);
    for (const { position } of views) assert.ok(inside(position) && position.y > 0 && position.y < 3);
  });

  it("asks for no view of a door's opening and lets no eye stand beyond it", () => {
    const whole = roomViews(corner(), ROOM, LIMITS, refuse);
    const open = roomViews(corner([{ id: "door", kind: "passage", fill: { type: "void", width: 1, height: 2 },
      wall: { from: "loft", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } } }]), ROOM, LIMITS, refuse);
    assert.ok(Math.abs(whole.area - open.area - 2) < 1e-9);
    for (const { position } of open.views) assert.ok(inside(position));
  });

  it("keeps the eyes where the caller lets a viewer stand", () => {
    const stands = (eye: IAutoMovieVector3): boolean => eye.y > 1 && eye.y < 2;
    const { views } = roomViews(corner(), ROOM, { ...LIMITS, stands }, refuse);
    assert.ok(views.length > 0);
    for (const { position } of views) assert.ok(stands(position));
  });

  it("names the limit that is outside its range", () => {
    assert.throws(() => roomViews(corner(), ROOM, { ...LIMITS, spacing: 0 }, refuse),
      (error: unknown) => error instanceof AggregateError && error.errors[0].segments[0] === "spacing");
  });

  it("owes no view to a space without faces", () => {
    assert.deepEqual(roomViews({ ...corner(), rooms: [] }, "yard/lawn", LIMITS, refuse), { views: [], area: 0, read: 0, unread: [] });
  });
});
