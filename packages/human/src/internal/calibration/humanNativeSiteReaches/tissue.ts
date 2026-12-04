import type { IReaches } from "./IReaches";
import { positive } from "./positive";

export function tissue(reaches: IReaches, bone: IReaches, ratio: number): IReaches {
  positive("the tissue's ratio", ratio);
  function one(name: keyof IReaches): number {
    positive("the " + name + " reach", reaches[name]);
    if (bone[name] < 0 || bone[name] > reaches[name]) throw new Error("site reaches: the " + name + " reach's bony part must lie between zero and the reach");
    return bone[name] + ratio * (reaches[name] - bone[name]);
  }
  return {
    front: one("front"),
    back: one("back"),
    lateral: one("lateral"),
    medial: one("medial"),
  };
}
