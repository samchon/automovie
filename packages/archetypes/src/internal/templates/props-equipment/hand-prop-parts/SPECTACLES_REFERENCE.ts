import type { AutoMovieArchetypeSpectacles } from "../../../../templates/props/AutoMovieArchetypeSpectacles";

export const SPECTACLES_REFERENCE: Readonly<Pick<AutoMovieArchetypeSpectacles.IParams, AutoMovieArchetypeSpectacles.Authored | "style">> = Object.defineProperty(
    {
      style: "eyeglasses" as const,
      width: 0.14,
      thickness: 0.003,
      mass: 0.03,
    },
    "reading",
    {
      value: {
        style: "reading",
        width: 0.14,
        thickness: 0.003,
        mass: 0.03,
        lensHeight: 0.02,
      },
    },
  );
