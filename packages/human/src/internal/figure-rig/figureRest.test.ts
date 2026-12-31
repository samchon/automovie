import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigJoint, IAutoMovieRigSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFigure } from "./IHumanFigure";
import { figureEnds } from "./figureEnds";
import { figureRelations } from "./figureRelations";
import { figureRest } from "./figureRest";
import { restFrames } from "./restFrames";

test("end targets and overlap allowances share one traversal of the resting links", () => {
  let frames: number = 0;
  let names: number = 0;
  const joints: IAutoMovieRigJoint[] = ["chest", "leftHand"].map((id, i) => ({
    id, child: id, parent: i ? "chest" : "hips",
    get frame() {
      ++frames;
      return { position: { x: i / 4, y: 1 - i, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() };
    },
    motion: { type: "axes", axes: [] },
  }));
  const solids: IHumanFigure["solids"] = joints.map(({ id, parent }) => ({
    carrier: { bone: id, parent, origin: { x: 0, y: 0, z: 0 } },
    shapes: [{
      kind: "sphere", material: "skin", radius: 0.25, id,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }],
  }));
  const sites: IAutoMovieRigSite[] = ["left", "right"].flatMap((side) =>
    ["Palm", "Heel", "ToePads", "ThumbTip", "IndexTip", "MiddleTip", "RingTip", "LittleTip"]
      .map((part): IAutoMovieRigSite => ({
        get id() {
          ++names;
          return side + part;
        },
        on: { type: "link", id: side + "Hand", frame: {
          position: { x: 1 / 8, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity(),
        } },
        surface: { type: "point" },
      })),
  );
  const ends = figureEnds(restFrames(joints), sites);
  const relations = figureRelations({ solids }, restFrames(joints));
  assert.ok(frames > joints.length);
  names = 0;
  for (const end of ends) assert.ok(sites.find((site) => site.id === end.site));
  assert.ok(names > sites.length);
  frames = names = 0;
  const rest = figureRest({ solids }, joints, sites);
  assert.deepEqual(rest, { ends, relations });
  assert.deepEqual(rest.ends[0]!.rest.position, { x: 3 / 8, y: 0, z: 0 });
  assert.equal(rest.relations[0]!.gap, -0.25);
  assert.ok(frames <= joints.length);
  assert.ok(names <= sites.length);
});
