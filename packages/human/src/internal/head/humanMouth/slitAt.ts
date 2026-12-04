import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

export function slitAt(mouth: IAutoMovieHumanOralAnatomy, z: number): number {
  const over: number = Math.abs(z) - (mouth.width - mouth.slit);
  if (over <= 0) return mouth.slit;
  return over >= mouth.slit
    ? 0
    : Math.sqrt(mouth.slit * mouth.slit - over * over);
}
