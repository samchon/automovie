# Cho 2025, external ear of Korean adults

Cho E, Won JY, Park MH, Oh JH, Lee IW, Choung YH, Cho YS, Han GC, Lee HJ. "Anthropometry of the External Ear in Korean Adults: A Multicenter Study." *Journal of Korean Medical Science* 40(22):e107, 2025, doi:10.3346/jkms.2025.40.e107. PMC12148551.

## Licence

CC BY-NC 4.0. Numbers are facts.

## Population and protocol

631 Korean adults (331 men, 300 women), 20 to 92 years, from facial 3D CT taken for other reasons; soft-tissue landmarks on CT reconstructions. The abstract says six hospitals; the participants and measurement methods say eight. Grade: measured.

## Measurement definitions

The [publisher's methods and Figure 1](https://doi.org/10.3346/jkms.2025.40.e107) define ear width as otobasion superius to the posterior contour, perpendicular to the superaurale-subaurale line (c-j). The actual public [`IAutoMovieHumanEar.breadth`](../../../interface/src/human/head/IAutoMovieHumanEar.ts) uses this definition. An earlier version of this note incorrectly called the public measure pra-pa; that was a failure to check the declaration against the technique note. Conchal length is concha superior to intertragic notch (g-h); conchal width is porion to the strongest antihelical curvature (b-k). Protrusion is the scalp distance at superaurale or tragal level. None supplies a rolled helix path, crural fork or conchal floor depth.

## Protrusion direction follow-up, campaign #3062

The publisher's Measurements passage and Figure 1 caption were directly reopened, and [Figure 1A/B](https://jkms.org/ArticleImage/0063JKMS/jkms-40-e107-g001-m.jpg) was personally opened. The caption calls p1/p2 scalp distances "vertical distances" at superaurale/tragal levels. Panel B draws p2 between the scalp and auricular contours, horizontally in the image and parallel to p1. No world coordinate axes, three-dimensional measuring plane, nearest-surface algorithm or vector formula for a constructed head normal is specified there. The schematic's image direction must not silently become a world-axis or arbitrary-normal law.

The plate inspected at 05:54 used `dot(posterior-attachment,n)=P`, an internal projection that did not identify both scalp/rim endpoints. The source later used in CORE99716 instead reads an actual head-source point at the tragal height and the rim point on the same world-lateral line. Its observed distances are 20.60000000000001/21.69999999999999 mm; the independent scalp-query gaps are at most 1.42e-14 mm. World lateral is an explicit construction convention, not a direction established by Cho's schematic. This is a source endpoint observation, not final-skin protrusion or whole-ear acceptance.

The same snapshot still fails four head-source findings: two concha-frame basis errors and two left endpoint/chord observations. The plate's c-j lengths close at 26.20000000000011/26.300000000000008 mm, but that does not measure the complete relief envelope. Later concha-plane projection and helix-centreline changes were read as saved source, without treating the earlier result as their verification. Path offsets, carrier thickness and fork-join success remain separate from Cho's measured dimensions.

The completed HEAD67779 confirmation (start 06:55:32, 2/2 in 108,382 ms) subsequently reports empty source findings. Its actual named sa/sba endpoints retain public length/top expectations and the 1e-8 mm tolerance; the earlier input-height query is kept separately, with a left 1.7033149294e-6 mm gap after the endpoint's one-ULP unit conversion. Concha basis errors fall to 2.22e-16/2.78e-17. Sampled original rolled guides have zero observed height escape, not a complete world-extrema or final-skin certificate. The 40 raw section-concavity diagnostics are text-identical to CORE99716 and remain unresolved. These source checks do not establish the full physical ear or make the world-lateral p2 convention a published vector law.

## Values, mean (SD) mm (left / right where both given)

| Measure | Men | Women |
| --- | --- | --- |
| Ear length | 66.8 (10.4) / 67.1 (9.9) | 64.5 (10.1) / 64.5 (9.4) |
| Ear width | 28.9 (7.3) / 29.2 (7.5) | 27.5 (6.0) / 27.3 (6.3) |
| Insertion length | 54.7 (9.6) / 54.2 (10.0) | 53.4 (8.0) / 53.7 (8.3) |
| Conchal length | 28.0 (4.0) / 28.0 (4.8) | 27.0 (4.5) / 27.4 (4.4) |
| Conchal width | 18.7 (4.6) / 18.8 (4.6) | 18.2 (4.0) / 18.1 (4.0) |
| Protrusion at superaurale | 9.9 (3.7) | 8.3 (3.1) |
| Protrusion at tragal level | 19.5 (4.5) | 17.3 (4.6) |
| Lobular length | 25.3 (4.9) | 23.5 (4.3) |
| Auricle distance from the inferior orbital rim | 91.3 (12.4) / 90.0 (12.2) | 90.6 (11.6) / 90.0 (11.4) |

Ear length by age (left ear): men 63.9 mm at 20-29 to 69.5 mm at 70+; women 60.1 mm to 68.1 mm. All length measures correlate positively with age (strongest for insertion length, R = 0.354).

Lobule types by the angle between the auricle base and the line through the superior and inferior otobasion: tapering (69 degrees or less) 1.5 percent of men and 1.6 percent of women, square (70 to 109) 25.2 and 18.8 percent, pendulate (110 or more) 73.3 and 79.6 percent.

The introduction cites a Korean study in which ear length and width reach 90 percent of adult size at 14 to 15 years, against 9 to 12 years in Western populations.

## Limits

CT patients rather than a random sample; large SDs suggest landmark variability.
