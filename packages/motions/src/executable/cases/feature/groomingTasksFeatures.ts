import { AutoMovieMotionHumanGroomingTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, prop } = socialActCase;

const TIMING = { approach: 0.7, withdraw: 0.6 } as const;
const MIRROR = { type: "site", entity: "mirror", site: "glass" } as const;
const VIEW = { type: "world", transform: {
  position: { x: 0, y: 1.45, z: 0.3 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
} } as const;

const tool = (id: string) => prop(id, { x: 0.25, y: 1, z: 0.25 }, {
  tip: { x: 0, y: 0, z: 0.08 }, left: { x: 0.1, y: 0, z: 0 }, right: { x: -0.1, y: 0, z: 0 },
});
const basin = prop("basin", { x: 0, y: 0.85, z: 0.45 }, { bowl: { x: 0, y: 0, z: 0 } });
const mirror = prop("mirror", { x: 0, y: 1.5, z: 0.7 }, { glass: { x: 0, y: 0, z: 0 } });

/** Washing, shaving, hair and make-up, each at its stated tool and place. */
export function groomingTasksFeatures(): readonly IMotionFeatureCase[] {
  return [
    one("grooming-brush-teeth", () => Tasks.brushTeeth({
      ...TIMING, toothbrush: "brush", tip: "tip", hand: "right",
      quadrants: ["left", "front", "right"], strokesPerQuadrant: Tasks.BRUSHING.strokes,
      quadrantSeconds: Tasks.BRUSHING.quadrantSeconds,
      rinseAndSpit: { washbasin: "basin", seconds: 0.8, aboveMetres: 0.15 },
    }), ["quadrant0", "quadrant2", "brushed", "spat"], [tool("brush"), basin]),
    one("grooming-wash-hands", () => Tasks.washFaceAndHands({
      ...TIMING, mode: "hands", washbasin: "basin", tap: "tap", lever: "lever",
      spout: "spout", cycles: 4, cycleSeconds: 0.5, operateTap: true, strokeMetres: 0.05,
    }), ["opened", "lather", "closed"], [basin, prop("tap", { x: 0.1, y: 1, z: 0.5 }, {
      lever: { x: 0, y: 0.05, z: 0 }, spout: { x: -0.1, y: 0, z: -0.08 },
    })]),
    one("grooming-wash-face", () => Tasks.washFaceAndHands({
      ...TIMING, mode: "face", washbasin: "basin", tap: "tap", lever: "lever",
      spout: "spout", cycles: 4, cycleSeconds: 0.5, operateTap: false, strokeMetres: 0.04,
    }), ["wet", "lather", "rinsed"], [basin, prop("tap", { x: 0.1, y: 1, z: 0.5 }, {
      lever: { x: 0, y: 0.05, z: 0 }, spout: { x: -0.1, y: 0, z: -0.08 },
    })]),
    one("grooming-towel-hair", () => Tasks.towelDry({
      ...TIMING, mode: "hair", towel: "towel", sites: { left: "left", right: "right" },
      cycles: 5, cycleSeconds: 0.5, strokeMetres: 0.05,
    }), ["drying", "relax"], [tool("towel")]),
    one("grooming-comb", () => Tasks.combOrBrushHair({
      ...TIMING, prop: "comb", site: "tip", hand: "right", path: "topBack", strokes: 4,
      strokeSeconds: 0.8, steadyWithOtherHand: true, mirror: MIRROR,
    }), ["combing", "relax"], [tool("comb"), mirror]),
    one("grooming-shave", () => Tasks.shaveFace({
      ...TIMING, razor: "razor", blade: "tip", hand: "right",
      zones: ["cheekRight", "chin", "upperLip"], mirror: MIRROR, washbasin: "basin",
      rinseBetweenZones: true, strokes: 3, strokeSeconds: 0.6, strokeMetres: 0.04,
      rinseSeconds: 0.8,
    }), ["zone0", "rinse0", "zone1", "zone2"], [tool("razor"), basin, mirror]),
    one("grooming-makeup", () => Tasks.applyMakeup({
      ...TIMING, kind: "brushPowder", applicator: "brush", tip: "tip", hand: "right",
      compact: "compact", mirror: "tip", view: VIEW, targetSide: "right", strokes: 5,
      strokeSeconds: 0.5, strokeMetres: 0.03,
    }), ["applying", "relax"], [tool("brush"), tool("compact")]),
    one("grooming-compact-mirror", () => Tasks.checkCompactMirror({
      ...TIMING, compact: "compact", mirror: "tip", hand: "left", view: VIEW,
      holdSeconds: 1.5,
    }), ["applying", "relax"], [tool("compact")]),
    ...(["operateControl", "shampooHair", "washBody", "rinseFace"] as const).map((stage) =>
      one(`grooming-shower-${stage.toLowerCase()}`, () => Tasks.showerWash({
        ...TIMING, shower: "shower", control: "control", stage,
        sponge: { prop: "sponge", site: "tip" }, duration: 4, cycles: 4,
      }), [stage === "washBody" ? "wash0" : "working", "relax"], [
        prop("shower", { x: 0.3, y: 1.2, z: 0.4 }, { control: { x: 0, y: 0, z: 0 } }),
        tool("sponge"),
      ])),
  ];
}

function one(
  name: string,
  play: () => ReturnType<Parameters<typeof socialActCase>[0]["tracks"][number][2]>,
  order: readonly string[],
  props: ReturnType<typeof prop>[],
): IMotionFeatureCase {
  return socialActCase({ name, performers: ONE, order, props, tracks: [["a", "act", play]] });
}
