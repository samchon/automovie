import type { IAutoMovieArticulatedRig, IAutoMovieEffector, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IArticulatedRigBinding } from "../articulated-rig/IArticulatedRigBinding";
import { prepareArticulatedRigBinding } from "../articulated-rig/prepareArticulatedRigBinding";
import { admitEffectors } from "./admitEffectors";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

// A root with an arm root -> upper -> lower -> hand, plus `extra` siblings.
function binding(extra: number): IArticulatedRigBinding<string> {
  const bones: IAutoMovieArticulatedRig.IBone<string>[] = [
    { bone: "root", parent: null, rest: REST, joint: { type: "fixed" } },
    { bone: "upper", parent: "root", rest: REST, joint: { type: "fixed" } },
    { bone: "lower", parent: "upper", rest: REST, joint: { type: "fixed" } },
    { bone: "hand", parent: "lower", rest: REST, joint: { type: "fixed" } },
  ];
  for (let index: number = 0; index < extra; ++index)
    bones.push({ bone: `spare${index}`, parent: "root", rest: REST, joint: { type: "fixed" } });
  return prepareArticulatedRigBinding({ id: "arm", bones });
}

function effector(id: string, link: string, chain: string[]): IAutoMovieEffector<string> {
  return { id, kind: "hand", link, chain, contact: { position: { x: 0, y: 0, z: 0.1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

class CountedPlaces extends Map<string, number> {
  public gets: number = 0;
  public override get(key: string): number | undefined {
    ++this.gets;
    return super.get(key);
  }
}

describe("admitEffectors", (): void => {
  test("admits a chain running down parent links to the effector's link and copies it", (): void => {
    const input: IAutoMovieEffector<string>[] = [effector("grip", "hand", ["upper", "lower", "hand"])];
    const admitted = admitEffectors(input, binding(0));
    assert.deepEqual(admitted, input);
    assert.notEqual(admitted[0], input[0]);
    assert.notEqual(admitted[0]!.chain, input[0]!.chain);
    assert.notEqual(admitted[0]!.contact.position, input[0]!.contact.position);
  });

  test("refuses an unknown link, a repeated id, a chain off its link and a broken chain", (): void => {
    const rig: IArticulatedRigBinding<string> = binding(0);
    const cases: [IAutoMovieEffector<string>[], RegExp][] = [
      [[effector("grip", "tail", [])], /names no link tail/],
      [[effector("grip", "hand", []), effector("grip", "lower", [])], /grip repeats/],
      [[effector("grip", "hand", ["upper", "lower"])], /chain ends off its link/],
      [[effector("grip", "hand", ["root", "lower", "hand"])], /chain breaks at lower/],
    ];
    for (const [effectors, message] of cases)
      assert.throws((): unknown => admitEffectors(effectors, rig), message);
  });

  test("looks each link up once in the rig's name index, whatever the rig's size (#4719)", (): void => {
    // One lookup per effector link and per chain link after the first: 1 + 2.
    // A scan of the rig's bones per lookup grows with the rig instead.
    for (const extra of [0, 300]) {
      const rig: IArticulatedRigBinding<string> = binding(extra);
      const places: CountedPlaces = new CountedPlaces(rig.places);
      admitEffectors([effector("grip", "hand", ["upper", "lower", "hand"])], { ...rig, places });
      assert.equal(places.gets, 3);
    }
  });
});
