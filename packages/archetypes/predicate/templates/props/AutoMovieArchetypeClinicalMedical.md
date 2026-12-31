# src/templates/props/AutoMovieArchetypeClinicalMedical.ts#AutoMovieArchetypeClinicalMedical.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeClinicalMedical.part` delegates directly to `declareClinicalMedicalPart` in `src/internal/templates/clinical-medical/clinical-medical/declareClinicalMedicalPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/clinical-medical/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareClinicalMedicalPart` dispatches by `params.kind` (default `"stethoscope"`) to only the matching kind builder and binds its active non-`mass` dimensions against `clinicalDraw(params)` (`CLINICAL_UNITS`, per-kind `KINDS`, linear fit constraints including `canvasClearance`, and stretcher `canvas` choice `prescribed` vs `sheet`). The six builders use `ownSizes` and symbolic `scaled`/`sum`/`difference` AST expressions:
- `declareStethoscopePart`: diaphragm, tube-profile chestpiece (`clinicalChestDrawing`), chest stem, rigid or `cord`-yielding `stem` (re-mounting chestpiece pieces onto stem ports when limp), yoke bevelled block, symmetric arms/ear tubes/earpieces (`sidesAlike`), and spring.
- `declareSyringePart`: bored barrel, flange, tapered shoulder, hub, needle, graduation rings, sliding `plunger` carrying seal/crossed webs/thumb rest, `capSeat` port and site.
- `declareNeedleCapPart`: bored wall and closed end exposing `seat` port/site matching the syringe hub.
- `declareThermometerPart`: bevelled body, rounded cover with window/keyhole cutouts, tapered nose, probe, glass screen, and sliding `button` key.
- `declareBandageRollPart`: hollow fabric roll with `thinning` form control, follower `settle` slide, `unwound` channel, `formula`/`table` couplings (`thinnedRoll`), and rigid or `sheet`-yielding `tail` with corner pin.
- `declareStretcherPart`: poles, sleeves, spreaders, handles, feet, symmetric grips (`sidesAlike`), and either flat or `load`-morphed `stretcherCanvas` (or `sheet`-yielding cloth with four pinned corners when `sheet` is supplied).

The Model Compiler and geometry/physics engines evaluate all meshes, form morphs, joint couplings, sheet/cord yields, mass allocation, and fit findings; no local solving, tolerances, hidden repairs, or stores run in this template. Inactive kinds and inactive `tube`/`sheet`/`sag` branches are not constructed.

- satisfied: true
