import type { IAutoMovieHumanTrunkSectionFamily, IAutoMovieHumanTrunkViews } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanTrunkSectionFamilyDefine } from "./humanTrunkSectionFamilyDefine";

describe("humanTrunkSectionFamilyDefine", () => {
  const views: IAutoMovieHumanTrunkViews = {
    perineum: { y: 0, x: 0 },
    sites: [site("waist", 0.4), site("hip", 0.5)],
  };

  test("names one plane per site and passes each its own previous plane", () => {
    const first: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane> = humanTrunkSectionFamilyDefine(views);
    assert.deepEqual([...first.keys()], ["waist", "hip"]);
    assert.equal(first.get("hip")!.y, 50);
    let reads: number = 0;
    const hip: IAutoMovieHumanTrunkSectionFamily.IPlane = first.get("hip")!;
    const previous: Map<string, IAutoMovieHumanTrunkSectionFamily.IPlane> = new Map([
      [
        "hip",
        {
          ...hip,
          resolve: (): IAutoMovieHumanTrunkSectionFamily.IFullness => {
            reads++;
            return hip.resolve();
          },
        },
      ],
    ]);
    const second: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane> = humanTrunkSectionFamilyDefine(views, previous);
    second.get("waist")!.resolve();
    assert.equal(reads, 0);
    second.get("hip")!.resolve();
    assert.equal(reads, 1);
  });

  test("refuses a repeated plane name", () => {
    assert.throws(
      () => humanTrunkSectionFamilyDefine({ ...views, sites: [site("waist", 0.4), site("waist", 0.5)] }),
      /repeats the named plane waist/,
    );
  });
});

function site(name: string, shoulder: number): IAutoMovieHumanTrunkViews.ISite {
  return {
    site: name,
    y: shoulder * 100,
    half: 10,
    front: 10,
    back: -10,
    fullness: { type: "shoulder", shoulder },
  };
}
