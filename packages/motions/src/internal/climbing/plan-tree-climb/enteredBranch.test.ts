import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { enteredBranch } from "./enteredBranch";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function on(subject: string, site: { affordance: string } | { point: string }): IAutoMovieMotionHumanContactWindow.ISupport {
  return { kind: "prop", subject, ...site };
}

function plants(left: IAutoMovieMotionHumanContactWindow.ISupport, right: IAutoMovieMotionHumanContactWindow.ISupport): IAutoMovieMotionHumanEntryState["supports"] {
  return [
    { part: "leftFoot", kind: "plant", support: left },
    { part: "rightFoot", kind: "plant", support: right },
  ];
}

function depart(body: IAutoMovieMotionHumanBody, supports: IAutoMovieMotionHumanEntryState["supports"]) {
  return enteredBranch(motionActionContext(body, {}, { supports }), "oak");
}

test("departs from the one branch both feet stand on, named by affordance or by point", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const branch = on("oak", { affordance: "branch0" });
  assert.deepEqual(depart(body, plants(branch, branch)), { site: "branch0", leftFoot: branch, rightFoot: branch });
  const point = on("oak", { point: "crotch" });
  assert.equal(depart(body, plants(point, point)).site, "crotch");
});

test("refuses feet that are not both on one branch of this tree", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const branch = on("oak", { affordance: "branch0" });
  const lone: IAutoMovieMotionHumanEntryState["supports"] = [{ part: "leftFoot", kind: "plant", support: branch }];
  for (const supports of [
    plants(branch, on("oak", { affordance: "branch1" })),
    plants(branch, { kind: "ground" }),
    plants(on("elm", { affordance: "branch0" }), on("elm", { affordance: "branch0" })),
    lone,
  ])
    assert.throws(() => depart(body, supports), AutoMovieMotionHumanRefusal);
});
