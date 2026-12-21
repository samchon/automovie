import type { IAutoMovieCompilerModel } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile models in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerModel extends AutoMovieCompilerModule implements IAutoMovieCompilerModel {
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get compile(): IAutoMovieCompilerModel["compile"] {
    return this.services.model.compile;
  }

  public get product(): IAutoMovieCompilerModel["product"] {
    return this.services.model.product;
  }

  public get checkForm(): IAutoMovieCompilerModel["checkForm"] {
    return this.services.model.checkForm;
  }

  public get prepareSites(): IAutoMovieCompilerModel["prepareSites"] {
    return this.services.model.prepareSites;
  }

  public get tangents(): IAutoMovieCompilerModel["tangents"] {
    return this.services.model.tangents;
  }

  public get rings(): IAutoMovieCompilerModel["rings"] {
    return this.services.model.rings;
  }

  public get polygonContacts(): IAutoMovieCompilerModel["polygonContacts"] {
    return this.services.model.polygonContacts;
  }

  public get encodeSkin(): IAutoMovieCompilerModel["encodeSkin"] {
    return this.services.model.encodeSkin;
  }

  public get prepare(): IAutoMovieCompilerModel["prepare"] {
    return this.services.model.prepare;
  }

  public get prepareSkinContact(): IAutoMovieCompilerModel["prepareSkinContact"] {
    return this.services.model.prepareSkinContact;
  }
}
