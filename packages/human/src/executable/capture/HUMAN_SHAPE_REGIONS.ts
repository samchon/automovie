import { sealHumanMeshLips } from "../../internal/profile-loft/face/sealHumanMeshLips";

const TRUNK: readonly string[] = ["trunk", "scapula", "spinalGroove"];
const LEG: readonly string[] = ["leg", "patella", "infrapatellarHollow"];
const NOSE: readonly string[] = ["nose", "noseTip", "noseWing", "noseRim", "columella"];
const EAR: readonly string[] = ["ear", "conchaBack", "helix", "earHollow", "concha", "earCanal"];
const FACE: readonly string[] = ["head", ...EAR, "lids", "globe", ...NOSE, "lips"];
const NOSTRILS: readonly string[] = [...FACE, "nostril"];
const SLIT: readonly string[] = [...NOSTRILS, "lipSlit"];
const HEAD: readonly string[] = [...SLIT, "mouth.sac"];
const DIGITS: readonly string[] = ["thumb", "index", "middle", "ring", "pinky"];
const TOES: readonly string[] = ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"];

/** Parts of the skin to mesh together and any finishing pass after meshing. */
export const HUMAN_SHAPE_REGIONS: Readonly<Record<string, {
  readonly parts: readonly string[];
  readonly beforeSeat?: boolean;
  readonly finish?: typeof sealHumanMeshLips;
}>> = {
  shape: {
    parts: [...TRUNK, "arm", ...LEG, "foot", ...HEAD, ...[...DIGITS, ...TOES].flatMap((name) => [name, `${name}Nail`])],
    finish: sealHumanMeshLips,
  },
  "shape.head": { parts: HEAD, finish: sealHumanMeshLips },
  "shape.head.lined": { parts: HEAD },
  "shape.head.slit": { parts: SLIT },
  "shape.head.nostrils": { parts: NOSTRILS },
  "shape.head.beforeNostrils": { parts: FACE },
  "shape.skull": { parts: ["head"] },
  "shape.skull.beforeSeat": { parts: ["head"], beforeSeat: true },
  "shape.ear": { parts: EAR },
  "shape.lids": { parts: ["lids"] },
  "shape.eyes": { parts: ["head", "lids", "globe"] },
  "shape.lips": { parts: ["lips"] },
  "shape.ridge": { parts: ["nose"] },
  "shape.wings": { parts: ["noseWing", "noseRim"] },
  "shape.columella": { parts: ["columella"] },
  "shape.nose": { parts: NOSE },
  "shape.neck": { parts: [...TRUNK, "head"] },
  "shape.neck.lined": { parts: [...TRUNK, ...HEAD] },
  "shape.neck.sealed": { parts: [...TRUNK, ...HEAD], finish: sealHumanMeshLips },
  "shape.arm": { parts: ["arm"] },
  "shape.trunk": { parts: TRUNK },
  "shape.shoulder": { parts: [...TRUNK, "arm"] },
  "shape.torso": { parts: [...TRUNK, "head", "arm", ...LEG] },
  "shape.hand": { parts: ["arm", ...DIGITS.flatMap((name) => [name, `${name}Nail`])] },
  "shape.foot": { parts: [...LEG, "foot", ...TOES.flatMap((name) => [name, `${name}Nail`])] },
};
