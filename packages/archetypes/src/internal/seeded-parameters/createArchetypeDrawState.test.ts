import { assert, test } from "../../../../../test/src/support/unit";
import { createArchetypeDrawState } from "./createArchetypeDrawState";

test("starts separate empty records and preserves an explicit fixed zero", (): void => {
  const units = { offset: "m" } as const;
  const first = createArchetypeDrawState("beam", units, undefined, { offset: 0 });
  const second = createArchetypeDrawState("beam", units, undefined);

  assert.equal(first.root, null);
  assert.equal(first.fixed.offset, 0);
  assert.deepEqual(second.fixed, {});
  first.values.offset = 2;
  first.models.profile = "narrow";
  first.figures.offset = "profile";
  first.given.offset = "m";

  assert.deepEqual(second.values, {});
  assert.deepEqual(second.models, {});
  assert.deepEqual(second.figures, {});
  assert.deepEqual(second.given, {});
  assert.notStrictEqual(first.bands, second.bands);
});

test("keys the root stream by the exact seed and the producer", (): void => {
  const units = { offset: "m" } as const;
  const root = createArchetypeDrawState("beam", units, 0).root;

  assert.equal(typeof root, "string");
  assert.equal(createArchetypeDrawState("beam", units, 0).root, root);
  assert.notEqual(createArchetypeDrawState("beam", units, 1).root, root);
  assert.notEqual(createArchetypeDrawState("post", units, 0).root, root);
});

test("replays a seed saved as its decimal text", (): void => {
  const units = { offset: "m" } as const;
  assert.equal(
    createArchetypeDrawState("seat", units, "31" as unknown as number).root,
    createArchetypeDrawState("seat", units, 31).root,
  );
});
