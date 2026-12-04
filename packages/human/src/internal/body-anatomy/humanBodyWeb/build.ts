import type { IAutoMovieHumanWebColumns, IAutoMovieHumanWebCrests, IAutoMovieHumanWebInput, IAutoMovieHumanWebResult } from "@automovie/interface";
import { AutoMovieHumanWebColumns } from "../../../generation/AutoMovieHumanWebColumns";
import { AutoMovieHumanWebCrest } from "../../../generation/AutoMovieHumanWebCrest";
import { AutoMovieHumanWebMesh } from "../../../generation/AutoMovieHumanWebMesh";
import { AutoMovieHumanWebSurface } from "../../../generation/AutoMovieHumanWebSurface";

export function build(
  input: IAutoMovieHumanWebInput,
): IAutoMovieHumanWebResult {
  const crests: IAutoMovieHumanWebCrests = AutoMovieHumanWebCrest.of(input);
  const columns: IAutoMovieHumanWebColumns = AutoMovieHumanWebColumns.of(
    input,
    crests,
  );
  const surface: AutoMovieHumanWebSurface.IPrepared = AutoMovieHumanWebSurface.of(
    columns.rows,
    columns.crestRow,
  );

  return AutoMovieHumanWebMesh.of(input, crests, columns, surface);
}
