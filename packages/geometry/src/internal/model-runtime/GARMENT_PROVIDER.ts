import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import { installCut } from "../garment-cut/installCut";
import { modelCut } from "./modelCut";

/** Cuts the pieces of a garment. A garment alone has no drawing, since it takes its shape on whoever wears it. */
export const GARMENT_PROVIDER: IAutoMovieCompilerModelProvider = {
  products: { garment: ["cut"] },
  install(registry) {
    const cut: ReturnType<typeof installCut> = installCut(registry);
    return (
      request: IAutoMovieCompilerRequest,
    ): IAutoMovieCompilerModelProvider.IView => {
      // The service asks here for the listed product of the listed kind alone.
      const product = (
        source: unknown,
        demand: unknown,
      ): ReturnType<typeof modelCut> =>
        modelCut(request, cut, source as IAutoMovieCompilerModel.IInput<"garment">, demand as IAutoMovieCompilerModel.ICut);
      return { product: product as IAutoMovieCompilerModel["product"] };
    };
  },
};
