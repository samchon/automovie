# src/templates/props/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`src/internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart.ts#declareTabletopSocialPropsPart` selects one variant using `REFERENCE`, the merged `COLORS`, `HEAD` and `SIGN`. The default is `cardDeck`. Each assembly exposes a base. `matterOf` selects shared matter for a stated or reference total, otherwise weighed matter or the case density. `AutoMovieArchetypeMeasure` expresses lengths, offsets and travel for the compiler.

For `singleCard`, the paper block uses `colors.face`. The drawn back uses `colors.back` and a double-margin reduction along both dimensions. The card fixes to the rig and carries the print on its top port. The physical block supplies `rest`, `top`, `pivot`, `pivotTop`, `sides`, `ends` and `mouth`. The independent models returned by `deckOfCards` use this branch.

For `cardDeck` and `cardHand`, `src/internal/templates/tabletopsocialprops/fannedCardGroup.ts#fannedCardGroup` declares counted blocks, pivot hinges and `AutoMovieArchetypeCoupling.follow` ratios from stack position and fan travel. The deck exposes the two half sites, `topCard`, the `cutFrame` slide through `cut`, and the top hinge through `fanPivot`. The hand exposes `pinch`, `mouth` and `fan`, with opposite follower ranges on either side of the middle.

`buildMatchLeaves` pairs a wooden block with a turned head from the chosen profile. A loose match fixes both to its rig with `grip` and `head`. The box uses width, height, length, wall and play to declare a sleeve, tray and ends, plus a strike strip, tray travel and a line of matches. It exports `sleeve`, `trayPush`, `trayInside`, `strikeStrip` and the `tray` slide control. The chess clock uses a padded case, paired displays and turned buttons with press sites and slide controls. `src/internal/templates/tabletopsocialprops/layClockReading.ts#layClockReading` selects strokes by character and positions the drawn bars from sign dimensions and display height, defaulting each reading to `5:00`.

`packages/geometry/src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart` consumes the shapes, joins, counts, sites and mass rules. These props have no garment or drape inputs. Archetypes still needs to preserve inputs in several branches. A hand or counted deck ignores `margin` and `colors.face` because the group receives only back-coloured paper. Both need the inset print on the counted member. A box constructs the head but passes only the stick to the course, so a new head profile cannot reach the result. The course needs a complete match definition, built only when used. A negative match count bypasses the course through `count > 0`, and an empty loose-match profile reaches `profile.at(-1)!.out`. Archetypes must forward faulty counts and profiles for compiler findings without dropping them or dereferencing a missing station.

- satisfied: false

# src/templates/props/AutoMovieArchetypeTabletopSocialProps.ts#AutoMovieArchetypeTabletopSocialProps.deckOfCards

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`deckOfCards` passes the collection and the public `part` callback to `src/internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart.ts#declareDeckOfCardsPart`. The helper sends `cards` unchanged to the collection with bounds zero and 4,294,967,295. `packages/compiler/src/internal/content/collection.ts#collection` checks the whole count before calling the builder. Zero succeeds with no models. Rejection produces an empty array and a parameter finding with the original value, `cards` path and axis, and inclusive bounds.

The first callback declares one `singleCard` with all remaining stock options. Later callbacks share this immutable assembly within the call. `src/internal/primitives/part/declarePartUse.ts#declarePartUse` creates a fresh occurrence for each index and `declarePartModel.ts#declarePartModel` wraps it with the supplied prefix or `card` followed by that zero-based index. The result preserves collection order. There is no cross-call store or fan, cut or placement shared between models.

`declareTabletopSocialPropsPart` takes width, length, thickness, corner and fan inset from the caller or `REFERENCE.singleCard`. It fixes the face-coloured paper block to the rig floor and a drawing-only back to the block's top. Both colours default through `COLORS`. The back uses one tenth of stock thickness and subtracts twice the supplied or reference margin from width and length. `matterOf` uses shared paper for explicit per-card `kg` or the reference mass when dimensions and corner are omitted. Otherwise paper density determines mass. The print adds no mass or collider.

`AutoMovieArchetypePart.assemble` exports the floor as `base`. The stock's half thickness locates `rest` and `top`, the inset locates `pivot` and `pivotTop`, the two spans provide `sides` and `ends`, and twice the corner reduces the `mouth` span. `AutoMovieArchetypeMeasure` preserves the bindings for `packages/geometry/src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart` to resolve dimensions, mounting, sites and mass. This branch has no moving joint, coupling, garment, draw, local fit or clearance solution. It uses public primitives and never calls the deck factory recursively.

- satisfied: true
