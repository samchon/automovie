import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitStationarySeat } from "./admitStationarySeat";

const context = (supports: unknown[], props: Record<string, unknown>) =>
  ({ offset: 0, entry: { supports }, prop: (subject: string) => props[subject] }) as unknown as IAutoMovieMotionHumanActionContext;
const seat = (support: unknown) => ({ part: "seat", support });

test("admits a static prop seat, a prop that rests through the end, and ignores hand supports", () => {
  admitStationarySeat(context([seat({ kind: "prop", subject: "chair" })], { chair: { prop: {} } }), 2);
  admitStationarySeat(context([seat({ kind: "prop", subject: "cart" })], { cart: { prop: { motion: {} }, restsThrough: () => true } }), 2);
  admitStationarySeat(context([{ part: "leftHand", support: { kind: "person", subject: "ben" } }], {}), 2);
});

test("refuses a moving prop or a person under the seat or feet as an affordance on the seat", () => {
  for (const [supports, props] of [
    [[seat({ kind: "prop", subject: "cart" })], { cart: { prop: { motion: {} } } }],
    [[{ part: "leftFoot", support: { kind: "prop", subject: "cart" } }], { cart: { prop: {}, restsThrough: () => false } }],
    [[seat({ kind: "person", subject: "ben" })], {}],
  ] as const) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => admitStationarySeat(context([...supports], props), 2));
    assert.equal(refusal?.axis, "seat");
    assert.equal(refusal?.kind, "affordance");
  }
});
