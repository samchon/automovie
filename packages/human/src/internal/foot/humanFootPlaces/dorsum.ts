import { FOREFOOT } from "./FOREFOOT";

export function dorsum(footLength: number, share: number): number {
  if (share <= FOREFOOT[0]!.share) return FOREFOOT[0]!.height * footLength;
  for (let i: number = 0; i + 1 < FOREFOOT.length; i++) {
    const a: { readonly share: number; readonly height: number } =
      FOREFOOT[i]!;
    const b: { readonly share: number; readonly height: number } =
      FOREFOOT[i + 1]!;
    if (share <= b.share)
      return (
        (a.height +
          ((share - a.share) / (b.share - a.share)) * (b.height - a.height)) *
        footLength
      );
  }
  return FOREFOOT[FOREFOOT.length - 1]!.height * footLength;
}
