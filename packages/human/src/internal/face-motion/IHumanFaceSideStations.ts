import type { IHumanFaceStations } from "./IHumanFaceStations";

/** The stations of one side of a face, metres forward, up and away from the median plane. */
export type IHumanFaceSideStations = Readonly<Omit<IHumanFaceStations, "leftEye">>;
