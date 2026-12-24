import type { IAutoMovieModelSubstance } from "./IAutoMovieModelSubstance";

/**
 * The physical material of a model or of one part's surface: the identifier of
 * a common one, or the record of any other. It gives the measured friction
 * pairs, the struck sound, the density and the look that its user leaves out.
 *
 * The compiler knows `rubber`, `wood`, `steel`, `leather`, `teflon`, `sole`,
 * `hoof`, `ice`, `concrete`, `asphalt`, `stone`, `brick`, `glass`, `ceramic`,
 * `plastic`, `paper`, `fabric`, `foam`, `skin`, `wax`, `food`, `aluminium`,
 * `lead`, `iron`, `composite` and `felt`. Any other identifier gives nothing, and a
 * finding names it.
 *
 * - `sole`: the underside of a shoe.
 * - `hoof`: an animal's hoof or its horseshoe.
 * - `teflon`: PTFE; `plastic` is every other moulded polymer.
 * - `steel`: steel and other ferrous structural metal; `iron` is cast or wrought
 *   iron.
 * - `stone`: natural stone, such as granite or cobbles.
 * - `skin`: the skin of a living body, such as a quadruped's coat.
 * - `felt`: pressed fibre felt, such as a tennis ball's cover.
 * - `composite`: a mixed construction, whose declaration states how it sounds.
 */
export type AutoMovieModelMaterial = string | IAutoMovieModelSubstance;
