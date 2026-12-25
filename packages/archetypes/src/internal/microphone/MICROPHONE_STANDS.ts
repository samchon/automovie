import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** The form of each floor stand as its maker sells it. */
export const MICROPHONE_STANDS: Readonly<
  Record<
    AutoMovieArchetypeMicrophone.StandKind,
    Readonly<AutoMovieArchetypeMicrophone.IStandForm>
  >
> = {
  boomStand: { top: "boom", foot: "legs" },
  straightStand: { top: "clip", foot: "base" },
};
