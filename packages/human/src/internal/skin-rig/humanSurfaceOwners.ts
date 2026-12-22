/**
 * Name the owners of a finished skin as the rig and the appearance read them.
 *
 * A part with a reflection is the left one of its pair. Toes are numbered from
 * the big toe. The nail of a digit takes the digit's name with `.nail`. A cut
 * leaves its own surface: the eye pocket, the nasal passage, the slit between
 * the lips and the cavity behind it.
 *
 * A part has its own chart, so it has its own owner: the skin of the armpit and
 * of the webs beside the arm, that of the crotch beside the trunk, and the slit
 * beside the cavity. Webs are numbered from the thumb and from the big toe.
 * `HUMAN_MOUTH_LINING_OWNERS` names the parts of the one mouth.
 *
 * @param parts Part names of the surface. A reflected part ends in `.right`.
 * @returns The owner of each part. None repeats.
 */
export function humanSurfaceOwners(parts: readonly string[]): string[] {
  const all: ReadonlySet<string> = new Set(parts);
  return parts.map((part) => {
    const right: boolean = part.endsWith(".right");
    const base: string = right ? part.slice(0, -".right".length) : part;
    const nail: boolean = base.endsWith("Nail");
    const name: string | undefined = NAMES[nail ? base.slice(0, -"Nail".length) : base];
    if (!name) throw new RangeError(`Unknown part of the skin: ${part}`);
    const paired: boolean = right || all.has(`${part}.right`);
    if (paired !== (name.includes("*") || base === "globe"))
      throw new RangeError(`A part of the skin has the wrong number of sides: ${part}`);
    if (base === "globe") return right ? "eye.pocket" : "eye.pocket.mirror";
    return name.replace("*", right ? "right" : "left") + (nail ? ".nail" : "");
  });
}

/** Owner of each part. The side of a paired part stands at the asterisk. */
const NAMES: Readonly<Record<string, string>> = {
  trunk: "trunk", crotch: "trunk.crotch", head: "head.mass", nose: "nose", noseTip: "nose.tip", lips: "lips", lids: "eyelid.*",
  ear: "auricle.*", earTop: "auricle.*.rim", earFloor: "auricle.*.floor", earFold: "auricle.*.fold",
  globe: "eye.pocket", nostril: "nose.nostril.*", lipSlit: "mouth.slit", "mouth.sac": "mouth.sac",
  arm: "arm.*", armpit: "arm.*.pit",
  thumbWeb: "arm.*.web.1", indexWeb: "arm.*.web.2", middleWeb: "arm.*.web.3", ringWeb: "arm.*.web.4",
  bigtoeWeb: "leg.*.web.1", indextoeWeb: "leg.*.web.2", middletoeWeb: "leg.*.web.3", ringtoeWeb: "leg.*.web.4",
  thumb: "finger.*.thumb", index: "finger.*.index", middle: "finger.*.middle",
  ring: "finger.*.ring", pinky: "finger.*.pinky",
  leg: "leg.*", bigtoe: "toe.*.1", indextoe: "toe.*.2", middletoe: "toe.*.3", ringtoe: "toe.*.4", littletoe: "toe.*.5",
};
