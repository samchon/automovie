import type { IAutoMovieProjectSoftClothSelfContact as Cloth } from "@automovie/interface";

/** One projection pass's positions, predictions and inverse masses. */
export type IndexedClothMoment = Pick<Cloth.IProps, "position" | "predicted" | "inverseMass">;
