import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { humanMouthCreate } from "../head/mouth/humanMouthCreate";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import { placeHumanLipBorder } from "./placeHumanLipBorder";

/**
 * Register the face of a finished skin and place the oral anatomy behind its
 * closed lips, in the skin's space: millimetres, +X forward, +Y up, +Z right.
 */
export function registerHumanSkinFace(
  { positions, indices }: Pick<IHumanSurface, "positions" | "indices">,
  { joints: drawn, landmarks, parts }: Pick<IHumanLoftPreset, "joints" | "landmarks" | "parts">,
  joints: IHumanLoftPreset["joints"],
  jaw: AutoMovieVector3Tuple,
  sex: "female" | "male",
): { faceLandmarks: IAutoMovieHumanFaceLandmarks; mouth: IAutoMovieHumanOralAnatomy } {
  const [from, to] = [drawn.head!, joints.head!];
  const turn = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [z, y, -x];
  const place = (name: IHumanLoftPreset.Landmark): AutoMovieVector3Tuple => {
    const p: AutoMovieVector3Tuple = landmarks[name];
    return turn([p[0] + to[0] - from[0], p[1] + to[1] - from[1], p[2] + to[2] - from[2]]);
  };
  const eye = joints.leftEye!;
  const left: NonNullable<IAutoMovieHumanFaceLandmarks["leftEye"]> = {
    globe: turn(eye), endocanthion: place("endocanthion"), exocanthion: place("exocanthion"),
  };
  const reflect = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x, y, -z];
  const [stomion, upper, lower, menton, cervical, cheilion] = [
    place("stomion"), place("labraleSuperius"), place("labraleInferius"), place("menton"), place("cervical"), place("cheilion"),
  ];

  // The front profile of the head: edges of the skin that cross the midline.
  const profile: [number, number, number, number][] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const ends: [number, number][] = [];
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [3 * indices[i + k]!, 3 * indices[i + (k + 1) % 3]!];
      const [za, zb] = [positions[a + 2]!, positions[b + 2]!];
      if (za < 0 === zb < 0) continue;
      const t: number = za / (za - zb);
      ends.push([
        1000 * (positions[a]! + t * (positions[b]! - positions[a]!)),
        1000 * (positions[a + 1]! + t * (positions[b + 1]! - positions[a + 1]!)),
      ]);
    }
    const [p, q] = ends;
    if (p && q && Math.max(p[1], q[1]) > menton[1] - 1 && Math.min(p[1], q[1]) < stomion[1] + 60) profile.push([...p, ...q]);
  }
  const front = (y: number): number => {
    let best: number = -Infinity;
    for (const [px, py, qx, qy] of profile) {
      if (py < y === qy < y) continue;
      best = Math.max(best, px + (y - py) / (qy - py) * (qx - px));
    }
    return best > -Infinity ? best : menton[0];
  };
  const { mouth } = humanMouthCreate({
    stomion: stomion[1],
    width: Math.abs(cheilion[2]),
    upper: upper[1] - stomion[1],
    lower: stomion[1] - lower[1],
    gap: 0,
    subnasale: place("subnasale")[1],
    menton: [menton[0], menton[1]],
    cervical: [cervical[0], cervical[1]],
    sex: sex === "female" ? 1 : -1,
    gonion: place("gonion")[0],
    jaw: [jaw[0], jaw[1]],
    contact: () => stomion[1],
    front: (y) => (y === stomion[1] ? stomion[0] : front(y)),
  });
  const vermilion: IAutoMovieHumanOralAnatomy["vermilion"] =
    parts.lips && placeHumanLipBorder(parts.lips, joints);
  return {
    mouth: { ...mouth, ...(vermilion && { vermilion }) },
    faceLandmarks: {
      globe: reflect(left.globe), endocanthion: reflect(left.endocanthion), exocanthion: reflect(left.exocanthion),
      leftEye: left,
      nasion: place("nasion"), pronasale: place("pronasale"), subnasale: place("subnasale"),
      stomion, labraleInferius: lower, sublabiale: place("sublabiale"), pogonion: place("pogonion"), menton,
      cheilion: reflect(cheilion), tragion: reflect(place("tragion")),
    },
  };
}
