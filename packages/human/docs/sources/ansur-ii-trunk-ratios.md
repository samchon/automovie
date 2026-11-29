# ANSUR II trunk landmark heights and neck girth ratio

Derived from the ANSUR II public working databases recorded in `ansur-ii.md` (Gordon et al. 2014; Paquette and Parham 2017): https://tools.openlab.psu.edu/publicData/ANSUR_II_FEMALE_Public.csv and `..._MALE_Public.csv`, read in full on 2026-11-03.

## Licence

US Government work cleared for unlimited public release (see `ansur-ii.md`).

## Population and protocol

1,986 women and 4,082 men, US Army 2010 to 2012, standing erect, heights measured from the floor to the landmark, right side, millimetres. Each ratio is computed per subject, then its sample mean and SD (n - 1) per sex. Grade: measured.

## Values (per subject ratio, mean and SD; band = mean plus and minus 2.326 SD)

| Ratio | Women mean (SD) | Women band | Men mean (SD) | Men band | Union band |
| --- | --- | --- | --- | --- | --- |
| Chest height / stature | 0.7194 (0.0140) | 0.6867 to 0.7520 | 0.7351 (0.0105) | 0.7106 to 0.7596 | 0.6867 to 0.7596 |
| Buttock height / stature | 0.5118 (0.0156) | 0.4755 to 0.5482 | 0.5054 (0.0164) | 0.4672 to 0.5436 | 0.4672 to 0.5482 |
| Suprasternale height / stature | 0.8164 (0.0071) | 0.7999 to 0.8330 | 0.8191 (0.0071) | 0.8026 to 0.8355 | 0.7999 to 0.8355 |
| Cervicale height / stature | 0.8570 (0.0068) | 0.8411 to 0.8728 | 0.8639 (0.0066) | 0.8484 to 0.8793 | 0.8411 to 0.8793 |
| (Cervicale - suprasternale) / stature | 0.0405 (0.0071) | 0.0240 to 0.0571 | 0.0448 (0.0065) | 0.0296 to 0.0601 | 0.0240 to 0.0601 |
| Axilla height / stature | 0.7607 (0.0092) | 0.7393 to 0.7822 | 0.7567 (0.0090) | 0.7357 to 0.7776 | 0.7357 to 0.7822 |
| (Axilla - chest height) / stature | 0.0414 (0.0133) | 0.0104 to 0.0724 | 0.0216 (0.0097) | -0.0010 to 0.0442 | -0.0010 to 0.0724 |
| Tenth rib height / stature | 0.6485 (0.0111) | 0.6227 to 0.6742 | 0.6380 (0.0120) | 0.6100 to 0.6660 | 0.6100 to 0.6742 |
| Iliocristale height / stature | 0.6113 (0.0129) | 0.5814 to 0.6412 | 0.6044 (0.0128) | 0.5747 to 0.6340 | 0.5747 to 0.6412 |
| Omphalion height / stature | 0.6017 (0.0135) | 0.5703 to 0.6331 | 0.6014 (0.0129) | 0.5714 to 0.6314 | 0.5703 to 0.6331 |
| Crotch height / stature | 0.4802 (0.0151) | 0.4451 to 0.5154 | 0.4815 (0.0141) | 0.4487 to 0.5144 | 0.4451 to 0.5154 |
| Neck base circumference / neck circumference | 1.1262 (0.0315) | 1.0530 to 1.1994 | 1.0936 (0.0257) | 1.0338 to 1.1534 | 1.0338 to 1.1994 |

The 1st and 99th sample percentiles agree with the bands within 0.005 for every height ratio and within 0.008 for the neck ratio, so the bands are not an artefact of a normal assumption.

## Landmark heights against the trunk's length

How far each trunk landmark moves when the trunk is longer. The trunk length is T = suprasternale height - trochanterion height. Trochanterion stands in for the hip joint centres, since the top of the greater trochanter is level with the femoral head's centre. For each landmark, the height above trochanterion is regressed on T by ordinary least squares, per subject and per sex. A landmark that keeps its share of T has a slope equal to its share. The same files and subjects as above were read in full on 2026-11-29. Grade: measured.

| Landmark | Women share of T | Women slope (SE), residual SD mm | Men share of T | Men slope (SE), residual SD mm |
| --- | --- | --- | --- | --- |
| Iliocristale | 0.3105 | 0.4627 (0.0113), 13.8 | 0.2989 | 0.4490 (0.0086), 17.3 |
| Tenth rib | 0.4355 | 0.5719 (0.0102), 12.5 | 0.4087 | 0.5767 (0.0087), 17.4 |
| Chest point | 0.6737 | 0.7247 (0.0170), 20.7 | 0.7257 | 0.7191 (0.0079), 15.7 |
| Axilla | 0.8128 | 0.8848 (0.0105), 12.8 | 0.7963 | 0.8366 (0.0064), 12.8 |
| Acromion | 1.0112 | 0.9693 (0.0105), 12.7 | 1.0040 | 0.9688 (0.0070), 13.9 |

T is 484.3 (SD 27.3) mm for women and 537.7 (31.3) for men. Every slope up to the axilla stands above its share. A longer trunk is therefore not a uniform stretch: the stretch between trochanterion and iliocristale takes about 1.5 times its share. It is not a rigid thorax on a stretching waist either, because the chest point and axilla move 0.72 and 0.84 to 0.88 of the change. The acromion moves with suprasternale within 0.03.

## Cervicale against the neck's length

The neck's length is N = tragion height - suprasternale height, with tragion height = stature - tragion to top of head. Cervicale's height above suprasternale is regressed on N by ordinary least squares, per sex. The same files were read on 2026-11-29. Grade: measured.

| Sex | N mean (SD), mm | Cervicale above suprasternale, mean mm | Share of N | Slope (SE) | Residual SD, mm |
| --- | --- | --- | --- | --- | --- |
| Women | 172.3 (13.5) | 66.0 | 0.3829 | 0.5009 (0.0163) | 9.8 |
| Men | 186.5 (13.9) | 78.7 | 0.4221 | 0.4339 (0.0113) | 10.0 |

Cervicale moves about half of the neck's change, near its share of the length. The back of the neck therefore stretches about evenly from suprasternale's level up to the head. It does not ride the thorax with the spine's base.

## Limits

Army sample, adults 17 to 58, fitness standards narrowing the adiposity tails. Heights are to palpated bony landmarks (cervicale, suprasternale, tenth rib, iliocristale) or to surface points (chest point, buttock point, crotch) on a standing subject with arms hanging; a body in an A-pose raises the axilla. The neck circumference is taken at the infrathyroid level perpendicular to the neck's axis (`ansur-ii.md`); the neck base circumference's own wording in Gordon et al. 2014 was not reread for this note.
