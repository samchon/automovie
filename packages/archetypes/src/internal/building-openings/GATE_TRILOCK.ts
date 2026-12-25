import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The tripod turnstile read.
 */
export const GATE_TRILOCK: IAutoMovieModelSource = {
  type: "web",
  title: "Boon Edam Trilock 60 product data sheet",
  address: "https://websaweprd.blob.core.windows.net/cms-assets-us/2021-02/BEI_PDS_Trilock%2060.pdf",
  reads: "cabinet 178 mm wide, 965 mm high, 686 mm long; passage 457, 508 or 559 mm; barrier height 838 mm; arm reach 416 mm and 32 mm across on the drawing",
};
