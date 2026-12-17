# Eyelashes and brows

Both are placed on the prepared skin and move with it. Lashes are one thin tube per hair, which reads correctly from every direction. Brow hairs are drawn into an image on a few thin strips that lie over the skin.

Delivered models bind both to the body's own joints and shapes (`bindHumanAttachment`), so a blink or a raised brow reaches skin and hair through the same weights. Both meet the skin exactly at the key poses of the lids. Between them a brow strays by less than the 0.05 mm it keeps off the skin.

## Lashes

`prepareHumanEyelashes` recovers both lid margins of each eye and roots one row of lashes along each. `HUMAN_LASH_LAW` holds the numbers with their sources:

- 6.84 upper and 3.01 lower lashes per millimetre, sparser at the corners.
- The authored `length` is the longest upper lash. The lower row's longest is 0.7 of it.
- Each shaft leaves the lid at its lift angle, curls most at the root and thins from its middle to the tip.

Lift, curl, fan, diameter and the length profile are estimates from inspection.

`prepareHumanLashMesh` also draws ribbons, a lighter form for capture comparisons.

## Brows

The brow follows CharBaby's strip brows (MIT). Each ported function names its source.

1. `fitHumanBrowLine` scales and raises the brow of MediaPipe's average face (Apache-2.0) until its eye corners meet the head's.
2. `layoutHumanBrowStrips` lays six overlapping strips along it. Their height falls from 9 mm at the medial end to 2 mm at the tail, times the authored `thickness`.
3. `bindHumanBrowStrips` projects them onto the foremost skin, 0.10 to 0.38 mm above it.
4. `clearHumanBrowStrips` lifts them until no strip cuts the skin at rest or in five full expressions. It refuses a face that would need more than 1 mm.
5. `bakeHumanBrowHair` draws up to 352 hairs on each strip. They stand up near the nose and lie along the arch farther out.

`density` decides how many hairs are drawn, and how thick and opaque they are. Gray brows mix white hairs in the same share as gray scalp hair.

The image is cut out at half opacity. `applyCoverageMipmaps` in `@automovie/render` keeps the cut-out share equal at every distance, so brows do not thin out in wide shots.

## Limits

- The brow widths come from young Korean women. Brows do not respond to sex, age or the femininity control.
- The source fits a brow to a photo. Without one, every brow uses the source's example depth and scatter, so brows differ in shape and density but not in how unruly they are.
