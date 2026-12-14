# MakeHuman face targets on HM08

MakeHuman community data, converted by `src/executable/convertHumanFaceUnits.ts` into `src/internal/face-units/HUMAN_FACE_UNITS_HM08.ts`, which records each file's SHA-256:

- HM08 `base.obj` and the default rig's `weights.default.json` and `rig.default.json`, MPFB2 commit d9648f3257a0b9712281d466245f30d656250154, https://github.com/makehumancommunity/mpfb2.
- `faceunits01` by Mika Suominen: the 52 ARKit face units as `.target` files on HM08, from https://github.com/naver/anny/tree/8f35dc2df1c4062fd2fae86734f9705de50c0c2b/src/anny/data/faceunits01/targets/faceunits.
- `visemes02.zip`: 15 visemes (`viseme_sil` to `viseme_U` in Meta's set) as targets on HM08, from https://files.makehumancommunity.org/functional/visemes02.zip, read on 2026-12-10.

## Reproduce the targets

Read each source from the commit above with `git cat-file blob` or `git archive`. Extract the bytes without text conversion. A Windows checkout can change the OBJ's line endings and fail its SHA-256 check. Place the OBJ, two rig files and unmodified ZIP in one directory. Put the 52 Anny targets under its `faceunits/` subdirectory.

From `packages/human`, run `node src/executable/convertHumanFaceUnits.ts <dir>` and compare `src/internal/face-units/HUMAN_FACE_UNITS_HM08.ts` to its checked-in bytes. The converter verifies the MPFB2 and ZIP digests before writing. The output includes one digest per Anny file, so the byte comparison also detects a different input target even when its decoded offsets are unchanged.

## Licence

CC0. The assets are carried into the repository as data. MPFB2's code is GPL-3 and is not used ([transfer algorithm](mpfb2-face-target-transfer.md)).

## What it holds

- Each target lists HM08 vertex indices and their offsets in decimetres, +X the model's left, +Y up, +Z forward. The jaw's targets (`jawOpen`, the open visemes) carry the jaw's swing as offsets too, so a rig that turns a jaw joint must take that swing out of them.
- The left and right face units are not exact mirror images: their shifts differ by up to 0.3 mm, 1.34 mm in `mouthSmileLeft` against `mouthSmileRight`.
- MPFB2's weights give each HM08 vertex its bones. The converter keeps the faces with a vertex the `head` bone's subtree in `rig.default.json` weighs, reads the jaw's side of the mouth from the `jaw` subtree's weight, and tells the upper lids from the lower by `orbicularis03` against `orbicularis04`.

## Used for

`src/internal/face-units/prepareHumanFaceUnitTargets.ts` carries every face unit and viseme onto a person's face (#5089).
